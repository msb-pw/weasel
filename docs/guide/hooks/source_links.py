"""Links the guide's code names to their source.

An inline `code` span that names something a package exports (`createScene`, `Scene<TData>`, `ops.insert`), a
package (`@weasel-js/geom`), or a file in the repo (`packages/geom/src/index.ts`) becomes a link to where it is
defined. The link goes to GitHub, at the newest commit origin/main also has, so the line it names is the line
GitHub shows. Under `dev:guide` each link also carries the working tree's file and line, and
assets/source-links.js adds a switch to the header that opens them in an editor on this machine instead.

A name several files export resolves to the one in the page's own packages (its `packages:` front matter, a list
of directories under packages/), then in a package the page names (`@weasel-js/...`), earliest first; a name that
is still ambiguous stays plain, as does code inside a link or a fence. An all-lowercase name is as likely a field
or a word (`id`, `start`), so it links only into the page's own packages; and on a page that has its own
packages, a name led by a lowercase letter links only into those and the packages the page names.

A link to a `.tsx` file, or to a file that imports a value from React (a type-only import does not count), carries
the React mark (a cyan atom, drawn by `assets/extra.css`), so a hook or a component stands out beside the
plain functions around it. A page that is React throughout sets `react: true` in its front matter instead: its
title carries the badge and its names do not repeat it. (A heading takes the badge by hand: `## Hooks { .react }`.)

The index is three `git grep` passes (top-level `export` declarations in the tree and at the pushed commit, and
the files importing React), run again when a build finds HEAD or the tree's diff under packages/ changed, so a
page rebuilt under `dev:guide` has current lines.
"""
import html
import json
import os
import re
import subprocess

REPO = "https://github.com/orochi235/weasel"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
SOURCES = [
    ":(glob)packages/*/src/**",
    ":(exclude,glob)**/*.test.*",
    ":(exclude,glob)**/*.stories.*",
    ":(exclude,glob)**/*.bench.*",
    ":(exclude,glob)**/*.fixture.*",
    ":(exclude,glob)**/*.fixtures.*",
    ":(exclude,glob)**/*Fixture.*",
    ":(exclude,glob)**/__tests__/**",
    ":(exclude,glob)**/fixtures/**",
    ":(exclude,glob)**/testing/**",
]
DECLARATION = re.compile(
    r"^export (?:declare |default |async |abstract )*"
    r"(?:function\*?|const|let|class|interface|type|enum|namespace)\s+([A-Za-z_$][\w$]*)"
)
# A scene's own methods are members of an interface, which no `export` line names. A page writes them bare
# (`childrenOf`), so without this a name some other package happens to export takes the link.
SCENE_TYPES = "packages/core/src/core/scene/types.ts"
MEMBER = re.compile(r"^  (?:readonly )?([a-z]+[A-Z][\w$]*)\??[(<:]")
REACT_IMPORT = r"""from ['"]react(-dom)?(/[^'"]*)?['"]"""
# The leading name of a span, bare or as a JSX tag, and what may follow it: a call, type arguments, a member, an
# index, or the rest of the tag.
NAME = re.compile(r"^(?:([A-Za-z_$][\w$]*)(?=$|[(<.\[])|<([A-Z][\w$]*)(?=[ />]))")
# A file named without its directory, as a page's "Read from" list does.
BASENAME = re.compile(r"^[\w.-]+\.(?:tsx?|mjs|json|css|md)$")
PACKAGE = re.compile(r"@weasel-js/([a-z0-9-]+)")
PATH = re.compile(r"^(?:packages|apps|scripts|docs)/[\w./@-]+$")
TAG = re.compile(r"(<[^>]+>)")

_serving = False
_index: dict = {}


def _git(*args: str) -> str:
    return subprocess.run(["git", "-C", ROOT, *args], capture_output=True, text=True).stdout


def _declarations(rev: str | None) -> dict[str, dict[str, int]]:
    """Every exported top-level name under packages/*/src, as name -> {file: first line}, in the tree or at a commit."""
    out = _git("grep", "-n", "-E", "^export ", *([rev] if rev else []), "--", *SOURCES)
    names: dict[str, dict[str, int]] = {}
    for row in out.split("\n"):
        fields = row.split(":", 3 if rev else 2)[-3:]
        m = DECLARATION.match(fields[-1]) if len(fields) == 3 else None
        if m:
            names.setdefault(m.group(1), {}).setdefault(fields[0], int(fields[1]))
    return names


def _packages() -> dict[str, str]:
    """npm name -> directory, for every package with a manifest."""
    found = {}
    for entry in sorted(os.listdir(os.path.join(ROOT, "packages"))):
        manifest = os.path.join(ROOT, "packages", entry, "package.json")
        if os.path.exists(manifest):
            with open(manifest, encoding="utf-8") as f:
                found[json.load(f).get("name", "")] = f"packages/{entry}"
    return found


def on_startup(command, **_):
    global _serving
    _serving = command == "serve"


def on_pre_build(config, **_):
    state = _git("rev-parse", "HEAD") + _git("diff", "HEAD", "--numstat", "--", *SOURCES)
    if _index.get("state") == state:
        return
    pushed = (_git("merge-base", "HEAD", "origin/main") or _git("rev-parse", "HEAD")).strip()
    _index.update(
        state=state,
        sha=pushed,
        tree=_declarations(None),
        pushed=_declarations(pushed),
        members=_members(None),
        pushed_members=_members(pushed),
        react=set(_git(
            "grep", "-l", "-E", "-e", REACT_IMPORT, "--and", "--not", "-e", "^import type ", "--", *SOURCES
        ).split("\n")),
        packages=_packages(),
    )


def _members(rev: str | None) -> dict[str, int]:
    """Each camel-cased member of the scene's interfaces, as name -> first line, in the tree or at a commit."""
    if rev:
        text = _git("show", f"{rev}:{SCENE_TYPES}")
    else:
        with open(os.path.join(ROOT, SCENE_TYPES), encoding="utf-8") as f:
            text = f.read()
    found: dict[str, int] = {}
    for n, row in enumerate(text.split("\n"), 1):
        m = MEMBER.match(row)
        if m:
            found.setdefault(m.group(1), n)
    return found


def _entry(file: str) -> str:
    """The file a package's directory stands for: its root barrel when it has one."""
    for name in ("src/index.ts", "src/index.tsx", "package.json"):
        if os.path.exists(os.path.join(ROOT, file, name)):
            return f"{file}/{name}"
    return file


def _name(text: str) -> str | None:
    m = NAME.match(text)
    return (m.group(1) or m.group(2)) if m else None


def _target(text: str, own: list[str], named: list[str]) -> tuple[str, int | None] | None:
    """The file, and line when it names a declaration, that a code span's text refers to."""
    package = PACKAGE.match(text)
    if package:
        directory = _index["packages"].get(f"@weasel-js/{package.group(1)}")
        return (_entry(directory), None) if directory else None
    if PATH.match(text):
        path = text.rstrip("/")
        return (path, None) if os.path.exists(os.path.join(ROOT, path)) else None
    if BASENAME.match(text):
        return None
    name = _name(text)
    files = _index["tree"].get(name) if name else None
    member = _index["members"].get(name) if name else None
    # A scene member, unless core or one of the page's own packages exports the name.
    if member and not any(f.startswith(d + "/") for f in (files or {}) for d in ["packages/core", *own]):
        return (SCENE_TYPES, member)
    if not files:
        return None
    if name.islower():
        named = []
    elif len(files) == 1:
        # A lowercase-led name may be a member (`journal.isActive()`) that some other package happens to export.
        file = next(iter(files))
        near = name[0].isupper() or not own or any(file.startswith(d + "/") for d in [*own, *named])
        return (file, files[file]) if near else None
    for directory in [*own, *named]:
        here = [(f, n) for f, n in files.items() if f.startswith(directory + "/")]
        if len(here) == 1:
            return here[0]
        if here:
            return None
    return None


def _link(text: str, target: tuple[str, int | None], badge: bool) -> str:
    file, line = target
    needs_react = file.endswith(".tsx") or file in _index["react"]
    react = " guide-src--react" if badge and line and needs_react else ""
    name = _name(text) or ""
    pushed = _index["pushed"].get(name, {}).get(file) if line else None
    if line and not pushed and file == SCENE_TYPES:
        pushed = _index["pushed_members"].get(name)
    kind = "tree" if os.path.isdir(os.path.join(ROOT, file)) else "blob"
    href = f"{REPO}/{kind}/{_index['sha']}/{file}" + (f"#L{pushed}" if pushed else "")
    local = f' data-file="{html.escape(file)}" data-line="{line or 1}"' if _serving and kind == "blob" else ""
    return f'<a class="guide-src{react}" href="{html.escape(href)}"{local}><code>{text}</code></a>'


def on_page_content(content, page, **_):
    names = _index["packages"]
    own = [f"packages/{name}" for name in page.meta.get("packages", [])]
    named = list(dict.fromkeys(
        names[f"@weasel-js/{m}"] for m in PACKAGE.findall(page.markdown or "") if f"@weasel-js/{m}" in names
    ))
    if page.meta.get("react"):
        content = content.replace("<h1 ", '<h1 class="react" ', 1)
    parts = TAG.split(content)
    out = []
    shut = 0  # depth inside <a> or <pre>, where code is left alone
    i = 0
    while i < len(parts):
        part = parts[i]
        if part.startswith(("<a ", "<a>", "<pre")):
            shut += 1
        elif part in ("</a>", "</pre>"):
            shut -= 1
        elif part == "<code>" and not shut and i + 2 < len(parts) and parts[i + 2] == "</code>":
            target = _target(html.unescape(parts[i + 1]), own, named)
            if target:
                out.append(_link(parts[i + 1], target, badge=not page.meta.get("react")))
                i += 3
                continue
        out.append(part)
        i += 1
    return "".join(out)


def on_post_page(output, **_):
    """Under dev:guide, tell the page where the checkout is so links can open in an editor. A built site never says."""
    if not _serving:
        return output
    meta = f'<meta name="guide-source-root" content="{html.escape(ROOT)}">'
    return output.replace("</head>", f"{meta}</head>", 1)
