"""What the guide's source links resolve against: everything the packages declare, and where.

`refresh(index)` reads each file under packages/*/src once (again only when its size or time changes) and keeps:

- every exported top-level declaration, with its members (an interface's or class's fields and methods, an object
  literal's keys, an enum's members, the keys of an inline object type), the types its declaration names (what it
  extends, a function's parameter and return types), and the string literals it declares;
- the strings code declares as ids (`id: 'clipboard.copy'`, a quoted key, a constant's value);
- each package's entry points (`@weasel-js/core/ops`), and for an entry that re-exports under short names
  (`createInsertOp as insert`) what each short name stands for;
- every tracked file by its name, the root manifest's scripts, and where each `--wzl-*` property is set.

source_scan.py reads each file.
"""
import json
import os
import re
import subprocess

from source_api import Reference
from source_scan import Decl, scan

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SOURCES = [
    ":(glob)packages/*/src/**",
    ":(exclude,glob)**/*.test.*",
    ":(exclude,glob)**/*.typetest.*",
    ":(exclude,glob)**/*.stories.*",
    ":(exclude,glob)**/*.bench.*",
    ":(exclude,glob)**/*.fixture.*",
    ":(exclude,glob)**/*.fixtures.*",
    ":(exclude,glob)**/*Fixture.*",
    ":(exclude,glob)**/__tests__/**",
    ":(exclude,glob)**/fixtures/**",
    ":(exclude,glob)**/testing/**",
]
REEXPORT = re.compile(r"export \{([^}]*)\} from '[^']+'")
CSS_PROPERTY = re.compile(r"^\s*(--wzl-[\w-]+)\s*:")
SCRIPT = re.compile(r'^    "([\w:.-]+)": "')
REACT_IMPORT = r"""from ['"]react(-dom)?(/[^'"]*)?['"]"""
def git(*args: str, stdin: str | None = None) -> str:
    return subprocess.run(["git", "-C", ROOT, *args], capture_output=True, text=True, input=stdin).stdout


def _entries() -> dict[str, str]:
    """Each import specifier a package publishes -> the source file behind it, as scripts/lib/packageEntries.mjs
    answers (the one definition the dev aliases and the API reference read too)."""
    script = (
        "import('./scripts/lib/packageEntries.mjs').then((m) => console.log(JSON.stringify("
        "m.workspaceEntries(process.cwd()).flatMap((p) => p.entries.filter((e) => e.source && !e.key.includes('*'))"
        ".map((e) => [e.specifier, 'packages/' + p.dir.split('/').pop() + '/' + e.source])))))"
    )
    try:
        out = subprocess.run(["node", "-e", script], cwd=ROOT, capture_output=True, text=True, timeout=20).stdout
        return dict(json.loads(out))
    except (OSError, ValueError, subprocess.SubprocessError):
        return {}


def _packages() -> tuple[dict[str, str], set[str]]:
    """npm name -> directory, for every package with a manifest; and the directories of the private ones."""
    found, private = {}, set()
    for entry in sorted(os.listdir(os.path.join(ROOT, "packages"))):
        manifest = os.path.join(ROOT, "packages", entry, "package.json")
        if os.path.exists(manifest):
            with open(manifest, encoding="utf-8") as f:
                package = json.load(f)
            found[package.get("name", "")] = f"packages/{entry}"
            if package.get("private"):
                private.add(f"packages/{entry}")
    return found, private


def _read(file: str) -> str:
    try:
        with open(os.path.join(ROOT, file), encoding="utf-8") as f:
            return f.read()
    except (OSError, UnicodeDecodeError):
        return ""


def _blobs(rev: str, files: list[str]) -> dict[str, str]:
    """The text of each of `files` at a commit, in one git process; a file the commit lacks is left out."""
    if not files:
        return {}
    proc = subprocess.run(
        ["git", "-C", ROOT, "cat-file", "--batch"],
        input="".join(f"{rev}:{f}\n" for f in files).encode(), capture_output=True,
    )
    out, at, found = proc.stdout, 0, {}
    for file in files:
        end = out.index(b"\n", at)
        header = out[at:end].split()
        at = end + 1
        if header[-1] == b"missing":
            continue
        size = int(header[-1])
        found[file] = out[at:at + size].decode("utf-8", "replace")
        at += size + 1
    return found


class Index:
    """See the module's docstring. `refresh` fills it, and fills it again when the checkout moved."""

    def __init__(self):
        self.state = None
        self._scanned: dict[str, tuple] = {}  # file -> ((size, mtime), decls, strings)

    def refresh(self) -> bool:
        """Bring the index up to the working tree. False when nothing under packages/ changed since the last call."""
        state = git("rev-parse", "HEAD") + git("diff", "HEAD", "--numstat", "--", *SOURCES)
        if state == self.state:
            return False
        self.state = state
        self.sha = (git("merge-base", "HEAD", "origin/main") or git("rev-parse", "HEAD")).strip()
        tracked = [f for f in git("ls-files").split("\n") if f]
        sources = [f for f in git("ls-files", "--", *SOURCES).split("\n") if f.endswith((".ts", ".tsx", ".mts"))]

        self.decls: dict[str, list[Decl]] = {}
        self.owners: dict[str, list[Decl]] = {}
        self.strings: dict[str, list[tuple[str, int, int, Decl | None]]] = {}
        for file in sources:
            try:
                stat = os.stat(os.path.join(ROOT, file))
            except OSError:
                continue
            stamp = (stat.st_size, stat.st_mtime_ns)
            cached = self._scanned.get(file)
            if not cached or cached[0] != stamp:
                cached = self._scanned[file] = (stamp, *scan(file, _read(file)))
            for decl in cached[1]:
                self.decls.setdefault(decl.name, []).append(decl)
                for member in decl.members:
                    self.owners.setdefault(member, []).append(decl)
            for text, line, rank, inside in cached[2]:
                self.strings.setdefault(text, []).append((file, line, rank, inside))
        for gone in set(self._scanned) - set(sources):
            del self._scanned[gone]

        self.react = set(git(
            "grep", "-l", "-E", "-e", REACT_IMPORT, "--and", "--not", "-e", "^import type ", "--", *SOURCES
        ).split("\n"))
        self.packages, self.unpublished = _packages()
        self.entries = _entries() or {name: _entry(d) for name, d in self.packages.items()}
        self.namespaces: dict[str, list[tuple[str, dict[str, str]]]] = {}
        for specifier, file in self.entries.items():
            if specifier.count("/") < 2:
                continue
            short = {}
            for group in REEXPORT.findall(_read(file)):
                for item in group.split(","):
                    words = item.split()
                    if words and words[0] != "type":
                        short[words[-1]] = words[0]
            self.namespaces.setdefault(specifier.rsplit("/", 1)[1], []).append((specifier, short))

        self.tracked = set(tracked)
        self.files: dict[str, list[str]] = {}  # a file's or a directory's own name -> every path that ends in it
        self.directories: set[str] = set()
        for file in tracked:
            self.files.setdefault(file.rsplit("/", 1)[-1], []).append(file)
            directory = file.rpartition("/")[0]
            while directory and directory not in self.directories:
                self.directories.add(directory)
                self.files.setdefault(directory.rsplit("/", 1)[-1], []).append(directory)
                directory = directory.rpartition("/")[0]
        self.scripts = {}
        for n, row in enumerate(_read("package.json").split("\n"), 1):
            m = SCRIPT.match(row)
            if m:
                self.scripts.setdefault(m.group(1), n)
        self.properties: dict[str, list[tuple[str, int]]] = {}
        for row in git("grep", "-n", "-E", "^[[:space:]]*--wzl-[A-Za-z0-9-]+[[:space:]]*:", "--", ":(glob)packages/*/src/**/*.css").split("\n"):
            fields = row.split(":", 2)
            m = CSS_PROPERTY.match(fields[2]) if len(fields) == 3 else None
            if m:
                self.properties.setdefault(m.group(1), []).append((fields[0], int(fields[1])))

        # Lines at the pushed commit, for the files that differ from it: the rest have the tree's own lines.
        changed = [f for f in git("diff", "--name-only", self.sha, "--").split("\n") if f]
        self.changed = set(changed)
        self.pushed: dict[str, tuple[dict, dict]] = {}
        wanted = [f for f in changed if f in self._scanned]
        for file, text in _blobs(self.sha, wanted).items():
            decls, strings = scan(file, text)
            self.pushed[file] = ({d.name: d for d in decls}, {s[0]: s[1] for s in reversed(strings)})
        self._memo: dict = {}
        self.reference = Reference(self, _read)
        with open(os.path.join(ROOT, "package.json"), encoding="utf-8") as f:
            self.site = json.load(f).get("homepage", "")
        return True

    def declared_in(self, file: str) -> list[Decl]:
        return self._scanned.get(file, (None, []))[1]

    def pushed_line(self, file: str, line: int | None, key: tuple | None) -> int | None:
        """The line a target has at the pushed commit: its own while the file is unchanged, else found by name."""
        if line is None or file not in self.changed:
            return line
        decls, strings = self.pushed.get(file, ({}, {}))
        if not key:
            return None
        if key[0] == "s":
            return strings.get(key[1])
        decl = decls.get(key[1])
        if not decl:
            return None
        if key[0] == "d":
            return decl.line
        if key[0] == "m":
            return decl.members.get(key[2], (None,))[0]
        return decl.literals.get(key[2])

    def one(self, name: str, near: Decl) -> Decl | None:
        """The declaration a type name written in `near`'s declaration means: the only one, else the one in its
        file, else the one in its package."""
        found = self.decls.get(name)
        if not found:
            return None
        if len(found) == 1:
            return found[0]
        package = "/".join(near.file.split("/", 2)[:2]) + "/"
        for test in (lambda d: d.file == near.file, lambda d: d.file.startswith(package)):
            here = [d for d in found if test(d)]
            if len(here) == 1:
                return here[0]
        return None

    def reach(self, decl: Decl) -> list[Decl]:
        """`decl`, then every type whose members reach it: what an interface extends, what an alias joins, the
        types a function's signature names, and what those extend in turn, three steps out."""
        found = self._memo.get(id(decl))
        if found is None:
            order: dict[int, Decl] = {}

            def walk(d: Decl, depth: int) -> None:
                order[id(d)] = d
                for ref in d.refs if depth else ():
                    other = self.one(ref, d)
                    if other and id(other) not in order and other.kind in ("interface", "type", "class"):
                        walk(other, depth - 1)

            walk(decl, 3)
            found = self._memo[id(decl)] = list(order.values())
        return found

    def member(self, decl: Decl, name: str) -> tuple[Decl, int] | None:
        """Where `decl` has a member `name`, its own or one that reaches it, as (owner, line)."""
        for owner in self.reach(decl):
            if name in owner.members:
                return (owner, owner.members[name][0])
        return None

    def literal(self, decl: Decl, text: str) -> tuple[Decl, int] | None:
        """Where `decl` declares the string `text`: in its own declaration, in a type that reaches it, or in the
        type of one of its members."""
        key = (id(decl), text)
        if key not in self._memo:
            found = next(((d, d.literals[text]) for d in self.reach(decl) if text in d.literals), None)
            if not found:
                types = {t for _, names in decl.members.values() for t in names}
                for other in filter(None, (self.one(t, decl) for t in sorted(types))):
                    if text in other.literals:
                        found = (other, other.literals[text])
                        break
            self._memo[key] = found
        return self._memo[key]


def _entry(directory: str) -> str:
    """The file a package's directory stands for: its root barrel when it has one."""
    for name in ("src/index.ts", "src/index.tsx", "package.json"):
        if os.path.exists(os.path.join(ROOT, directory, name)):
            return f"{directory}/{name}"
    return directory
