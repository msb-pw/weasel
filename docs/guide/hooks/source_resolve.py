"""Which code a name in the guide's prose means.

`Page.read` takes a page's inline code spans in order and answers, for each, the stretches of its text that link
and what each links to. One span can hold several: `scene.setPose(id, pose)` links `scene` and `setPose`.

What a name resolves to, strongest first:

- A span that is a package or one of its entry points (`@weasel-js/core/ops`), a path or the tail of one
  (`packages/geom/src`, `src/index.ts`, `index.ts` after a directory was named), a declared id (`clipboard.copy`,
  `kit:derived`: a string some `id:` in the source holds), a `--wzl-*` property, or an npm script.
- A declaration: an exported top-level name. Several files may export one name, so it resolves to the one in the
  page's own packages (its `packages:` front matter), then in a package the page names, earliest first, and stays
  plain while still ambiguous. An all-lowercase name links only into the page's own packages, where a bare
  declaration nothing exports links too.
- A member written after what it hangs off: `ops.insert` through the entry point's short names, `Scene.get`
  through the interface, `scene.selection.set` through the type each member is declared with, and `scene.setPose`
  through the type the receiver is named for.
- A member, an option key, a prop, or a string value written bare (`id`, `{ node, index? }`, `'hotkey'`): the
  nearest type named around it that has one. Around means the same span (a call's keys read the callee's options,
  a tag's props its props type), then the same paragraph, list item, or table row, then the table's header row,
  then earlier in the same `##` section, then the page's opening. A function stands for the types in its
  signature, an interface for what it extends.
- Failing those: a member of the scene's own interfaces (`childrenOf`), a camel-cased name exactly one
  declaration has as a member, a camel-cased name exactly one file exports, a package's directory name.

A wrong link is worse than none, so everything past the first two rules needs a type that really has the member,
and a name with two equally near candidates links nothing.
"""
import bisect
import os
import re
from typing import NamedTuple

from source_index import ROOT, Decl, Index
from source_tokens import WORDS, Tok, tokens

SCENE_TYPES = "packages/core/src/core/scene/types.ts"
PACKAGE = re.compile(r"^(@weasel-js/[a-z0-9-]+)((?:/[\w-]+)*)")
FILE = re.compile(r"^(?:[\w.@-]+/)*[\w.@-]+\.(?:tsx?|mts|mjs|cjs|js|json|css|md|svg|ya?ml|html|py|sh|wgsl|glsl)$")
DIRECTORY = re.compile(r"^(?:[\w.@-]+/)+[\w.@-]*$")
ID_SHAPED = re.compile(r"^[A-Za-z][\w-]*(?:[.:][\w-]+)+$")
SUBPATH = re.compile(r"^/[a-z][\w-]*$")
SCRIPT_RUN = re.compile(r"^npm run ([\w:.-]+)")
KEBAB = re.compile(r"^[a-z][a-z0-9]*(?:-[a-z0-9]+)+$")
HUMPED = re.compile(r"[a-z][A-Z]")
REACH = 40  # how many distinct declarations back a bare member looks for its owner
LOWERCASE_REACH = 12


class Target(NamedTuple):
    file: str
    line: int | None = None
    key: tuple | None = None  # finds the same thing at the pushed commit (see Index.pushed_line)
    decl: Decl | None = None  # the declaration it is, or the one that owns the member
    member: str | None = None
    title: str | None = None  # said on hover, when the text alone does not say where the link goes
    api: str | None = None  # its page in the API reference, when that is not its declaration's own


def _of(decl: Decl) -> Target:
    return Target(decl.file, decl.line, ("d", decl.name), decl)


class Page:
    def __init__(self, index: Index, own: list[str], named: list[str], dirs: list[str]):
        self.idx = index
        self.own = own
        self.named = named
        self.dirs = dirs
        self.ambient = [d for d in index.declared_in(SCENE_TYPES) if d.kind == "interface"]

    # ── declarations ────────────────────────────────────────────────────────────────────────────────────────────

    def _within(self, decl: Decl, directories: list[str]) -> bool:
        return any(decl.file.startswith(d + "/") for d in directories)

    def declared(self, name: str) -> tuple[Decl | None, bool]:
        """The declaration a name means on this page, and whether it is near: in the page's own packages or one
        it names."""
        every = self.idx.decls.get(name)
        if not every:
            return None, False
        found = [d for d in every if d.exported]
        lower = name.islower()
        for directory in self.own if lower else [*self.own, *self.named]:
            here = [d for d in found if d.file.startswith(directory + "/")]
            if len(here) == 1:
                return here[0], True
            if here:
                return None, False
        if len(found) == 1 and not lower and (name[0].isupper() or not self.own):
            return found[0], False
        if not found and HUMPED.search(name):
            # Something a file keeps to itself, which a page about that package may still name. Only a name with a
            # hump in it: an unexported `id` or `enabled` is some function's local, never what the page means.
            private = [d for d in every if self._within(d, self.own)]
            if len(private) == 1:
                return private[0], True
        return None, False

    def _narrow(self, found: list, file_of) -> list:
        """The candidates in the nearest place that has any: the page's packages, the ones it names, anywhere."""
        for directories in (self.own, self.named):
            here = [f for f in found if any(file_of(f).startswith(d + "/") for d in directories)]
            if here:
                return here
        return found

    def _sole_owner(self, name: str) -> Target | None:
        """A camel-cased member exactly one declaration has. (One all-lowercase word names too many things.)"""
        if name.islower():
            return None
        owners = self._narrow([d for d in self.idx.owners.get(name, ()) if d.exported], lambda d: d.file)
        return self._member(owners[0], name) if len(owners) == 1 else None

    def _member(self, decl: Decl, name: str) -> Target | None:
        found = self.idx.member(decl, name)
        if not found:
            return None
        owner, line = found
        return Target(owner.file, line, ("m", owner.name, name), owner, name, f"{owner.name}.{name}")

    def _member_types(self, target: Target) -> tuple:
        types = target.decl.members.get(target.member, (0, ()))[1] if target.decl and target.member else ()
        return tuple(filter(None, (self.idx.one(t, target.decl) for t in types)))

    def _string(self, text: str) -> Target | None:
        """A string the source declares as an id, when one file is where."""
        found = self.idx.strings.get(text)
        if not found:
            return None
        best = min(f[2] for f in found)
        found = self._narrow([f for f in found if f[2] == best], lambda f: f[0])
        if len({f[0] for f in found}) != 1:
            return None
        return Target(found[0][0], found[0][1], ("s", text), title=f"'{text}'")

    def _id(self, text: str, span: int) -> Target | None:
        """An id several things declare (`move` is an action and a preset), told apart by kind: the one declared
        in a constant the page names around here, or in one of a type it names (`Action`)."""
        found = [f for f in self.idx.strings.get(text, ()) if f[2] == 0 and f[3] is not None]
        if not found:
            return None
        near, far = self._around(span)
        names = {d.name for d in near} | {d.name for d in far}
        found = self._narrow([f for f in found if f[3].name in names or names.intersection(f[3].refs)], lambda f: f[0])
        if len({f[0] for f in found}) != 1:
            return None
        file, line, _, inside = found[0]
        return Target(file, line, ("s", text), title=f"{inside.name}: '{text}'")

    # ── whole spans: packages, paths, ids ───────────────────────────────────────────────────────────────────────

    def _path(self, text: str, span: int) -> Target | None:
        path = text.rstrip("/")
        if "/" in path and (path in self.idx.tracked or path in self.idx.directories):
            return Target(path)
        if "/" in path and "*" not in path and os.path.exists(os.path.join(ROOT, path)):
            return Target(path)  # not tracked yet
        every = [f for f in self.idx.files.get(path.rsplit("/", 1)[-1], ()) if ("/" + f).endswith("/" + path)]
        if not every:
            return None
        # Under a directory the page just named, the shallowest wins: `index.ts` after `packages/geom/src/`.
        for base in [*self._bases(span), *(self.own if len(self.own) == 1 else []), *self.dirs]:
            here = [f for f in every if f.startswith(base + "/")]
            if here:
                depth = min(f.count("/") for f in here)
                here = [f for f in here if f.count("/") == depth]
                return Target(here[0]) if len(here) == 1 else None
        near = self._narrow(every, lambda f: f)
        return Target(near[0]) if len(near) == 1 else None

    def _bases(self, span: int):
        """Directories named before this span in its section, nearest first, each with its parents up to the
        package."""
        at = bisect.bisect_left(self.paths, (span, ""))
        for k in range(at - 1, -1, -1):
            other, path = self.paths[k]
            if self.sections[other] != self.sections[span]:
                return
            base = path if path in self.idx.directories else path.rpartition("/")[0]
            while base.count("/") >= 1:
                yield base
                base = base.rpartition("/")[0]

    def _whole(self, text: str, span: int) -> "list[tuple[int, int, Target]] | Tok | None":
        """The links of a span that is not an expression; None when it is one; and for an id nothing declares by
        `id:` (`scene.edit`, `kit:setData`), a string to look for in the types around it."""
        package = PACKAGE.match(text)
        if package:
            name, sub = package.groups()
            self.packages.append((span, name))
            file = self.idx.entries.get(name + sub) or self.idx.entries.get(name)
            if not file and name in self.idx.packages:
                file = self.idx.packages[name]
            if file:
                self.paths.append((span, file))
            page = self.idx.reference.entry(name + sub) or self.idx.reference.entry(name)
            return [(0, len(text), Target(file, api=page))] if file else []
        if FILE.match(text) or DIRECTORY.match(text):
            target = self._path(text, span)
            if target:
                self.paths.append((span, target.file))
            return [(0, len(text), target)] if target else []
        if SUBPATH.match(text):
            for other, name in reversed(self.packages):
                if self.blocks[other] == self.blocks[span] and name + text in self.idx.entries:
                    return [(0, len(text), Target(self.idx.entries[name + text], title=name + text))]
            return []
        if text.startswith("--"):
            found = self.idx.properties.get(text, [])
            tokens = [f for f in found if f[0].endswith("/tokens.css")]
            found = tokens or found
            return [(0, len(text), Target(*found[0]))] if len({f[0] for f in found}) == 1 else []
        run = SCRIPT_RUN.match(text)
        script = run.group(1) if run else text if ":" in text else None
        if script in self.idx.scripts:
            start = run.start(1) if run else 0
            return [(start, start + len(script), Target("package.json", self.idx.scripts[script]))]
        if ID_SHAPED.match(text) or KEBAB.match(text):
            target = self._string(text)
            if target:
                return [(0, len(text), target._replace(title=None))]
            directory = f"packages/{text}"
            if directory in self.idx.packages.values():
                return [(0, len(text), Target(self.idx.entries.get(f"@weasel-js/{text}", directory)))]
            if ":" in text or "-" in text:
                return Tok(0, len(text), f"'{text}'", "string")
        return None

    # ── expressions ─────────────────────────────────────────────────────────────────────────────────────────────

    def _strong(self, tok: Tok) -> None:
        """Resolve what needs no context: a declaration near the page, a tag, a member of a resolved receiver."""
        name = tok.text
        if tok.role == "string":
            return
        if tok.role == "member":
            recv = tok.recv
            spaces = self.idx.namespaces.get(recv.text) if recv.target is None and recv.role in ("bare", "arg") else None
            if spaces:
                self._namespace(tok, recv, spaces)
            elif recv.types:
                self._through(tok, recv.types)
            return
        decl, near = self.declared(name)
        upper = name[0].isupper()
        if tok.role in ("key", "prop") and not upper:
            decl = None  # an option's name first means the option
        if decl and (near or upper):
            tok.target, tok.types = _of(decl), (decl,)
        elif decl:
            tok.fallback = _of(decl)
        if not tok.target and not tok.fallback and not upper and not name.islower():
            # A scene member, unless core or one of the page's own packages exports the name.
            exported = self.idx.decls.get(name, ())
            if not any(d.exported and self._within(d, ["packages/core", *self.own]) for d in exported):
                for ambient in self.ambient:
                    if name in ambient.members:
                        tok.fallback = self._member(ambient, name)
                        break

    def _namespace(self, tok: Tok, recv: Tok, spaces: list) -> None:
        """`ops.insert`: the entry point whose short names include the member, and the declaration it stands for."""
        found = [(s, short[tok.text]) for s, short in spaces if tok.text in short]
        found = self._narrow(found, lambda f: self.idx.entries[f[0]])
        decls = {id(d): d for d in filter(None, (self._export(s, original) for s, original in found))}
        if len(decls) != 1:
            return
        decl = next(iter(decls.values()))
        module = self.idx.reference.entry(found[0][0])
        tok.target = _of(decl)._replace(title=decl.name, api=module and f"{module}/{tok.text}")
        tok.types = (decl,)
        recv.target = Target(self.idx.entries[found[0][0]], title=found[0][0], api=module)

    def _export(self, specifier: str, name: str) -> Decl | None:
        found = [d for d in self.idx.decls.get(name, ()) if d.exported]
        if len(found) > 1:
            package = "/".join(self.idx.entries[specifier].split("/", 2)[:2]) + "/"
            found = [d for d in found if d.file.startswith(package)] or found
        return found[0] if len(found) == 1 else None

    def _through(self, tok: Tok, types: tuple) -> bool:
        for decl in types:
            target = self._member(decl, tok.text)
            if target:
                tok.target, tok.types = target._replace(title=None), self._member_types(target)
                return True
        return False

    def _around(self, span: int) -> tuple[list[Decl], list[Decl]]:
        """The declarations named around a span, nearest first, in two reaches: its own block and its table's
        header row, then earlier in its section and the page's opening."""
        if span in self._near:
            return self._near[span]
        near: dict[int, Decl] = {}
        block = self.by_block.get(self.blocks[span], [])
        for other, decl in reversed(block):
            if other < span:
                near.setdefault(id(decl), decl)
        for other, decl in block:
            if other > span:
                near.setdefault(id(decl), decl)
        if self.heads[span] is not None:
            for _, decl in self.by_block.get(self.heads[span], []):
                near.setdefault(id(decl), decl)
        far: dict[int, Decl] = {}
        for section in dict.fromkeys((self.sections[span], 0)):
            mentions = self.by_section.get(section, [])
            for k in range(bisect.bisect_left(mentions, span, key=lambda m: m[0]) - 1, -1, -1):
                if len(far) >= REACH:
                    break
                decl = mentions[k][1]
                if id(decl) not in near:
                    far.setdefault(id(decl), decl)
        self._near[span] = (list(near.values()), list(far.values()))
        return self._near[span]

    def _far(self, name: str, far: list[Decl]) -> list[Decl]:
        """How far back a bare name looks for its owner. A camel-cased name is distinctive enough to find across
        the section; an all-lowercase word (`x`, `end`, `key`) means too many things, so it looks only at the
        last few declarations named."""
        return far[:LOWERCASE_REACH] if name.islower() else far

    def _take(self, tok: Tok, target: Target | None) -> bool:
        if target:
            tok.target = target
            tok.types = (target.decl,) if target.member is None and target.decl else self._member_types(target)
        return bool(target)

    def _weak(self, tok: Tok, span: int, toks: list[Tok]) -> None:
        """Resolve a name from what is around it."""
        name = tok.text
        at = toks.index(tok)
        local = [d for other in reversed(toks[:at]) for d in other.types]
        local += [d for other in toks[at + 1:] if other.role != "member" for d in other.types]
        if tok.scope is not None and tok.scope.types:
            local = [*tok.scope.types, *local]
        near, far = self._around(span)
        if tok.role == "string":
            text = name[1:-1]
            for decl in [*local, *near, *far]:
                found = self.idx.literal(decl, text)
                if found:
                    owner, line = found
                    tok.target = Target(owner.file, line, ("l", owner.name, text), owner, text, f"{owner.name}: {name}")
                    return
            tok.target = self._id(text, span) or (self._string(text) if ID_SHAPED.match(text) else None)
            return
        if tok.role == "member":
            recv = tok.recv
            if recv.text in WORDS:
                return
            if recv.types and self._through(tok, recv.types):
                return
            twin, _ = self.declared(recv.text[0].upper() + recv.text[1:]) if recv.target is None else (None, False)
            if twin and self._through(tok, (twin,)):
                recv.target, recv.types = _of(twin)._replace(title=twin.name), (twin,)
                return
            if recv.target is not None and recv.target.member is None:
                return  # its receiver is a declaration that has no such member
        if tok.role == "arg":
            self._take(tok, tok.fallback)
            return
        if tok.role == "key":
            # Keys written together are one object: `{ id, from, to }` belongs to the type that has them all.
            group = [t for t in toks if t.role == "key" and t.scope is tok.scope]
            if len(group) > 1:
                for decl in [*local, *near, *far]:
                    if all(self.idx.member(decl, t.text) for t in group):
                        for t in group:
                            self._take(t, self._member(decl, t.text))
                        return
        if any(self._take(tok, self._member(decl, name)) for decl in [*local, *near]):
            return
        if tok.role == "bare":
            # The id of a constant named beside it (`undo` beside `undoAction`), then an id by its kind.
            for decl in [*local, *near]:
                if decl.id == name:
                    tok.target = Target(decl.file, decl.members["id"][0], ("s", name), title=f"{decl.name}: '{name}'")
                    return
            if self._take(tok, self._id(name, span)):
                return
        if name in self.params.get(self.blocks[span], ()):
            return  # a parameter of a call written beside it: `scrollRectPose(frame, offset)`, then `frame`
        if tok.role == "member" or (tok.role == "key" and len(group) > 1):
            return  # nothing near has it: a variable of a type the page does not say, or an object of its own
        value = toks[at + 1] if tok.role == "key" and at + 1 < len(toks) and toks[at + 1].role == "string" else None
        for decl in self._far(name, far):
            # `kind: 'noop'` belongs to a type that has the key and declares the value.
            if (not value or self.idx.literal(decl, value.text[1:-1])) and self._take(tok, self._member(decl, name)):
                return
        if self._take(tok, tok.fallback) or self._take(tok, self._sole_owner(name)):
            return
        if tok.role == "bare" and len(toks) == 1:
            camel = not name.islower() and self._string(name)
            self._take(tok, camel or self._package(name) or self._twin(name))

    def _package(self, name: str) -> Target | None:
        """A package by its directory's name: `core`, `geom`."""
        directory = f"packages/{name}"
        if directory not in self.idx.packages.values():
            return None
        if len(self.idx.owners.get(name, ())) > 2:
            return None  # a field's name more often than the package's: `text`, `paint`, `history`
        return Target(self.idx.entries.get(f"@weasel-js/{name}", directory), title=f"@weasel-js/{name}")

    def _twin(self, name: str) -> Target | None:
        """`scene` for `Scene`, when the type is one of the page's own."""
        decl, near = self.declared(name[0].upper() + name[1:])
        if decl and near and self._within(decl, self.own) and decl.kind in ("interface", "type", "class"):
            return _of(decl)._replace(title=decl.name)
        return None

    # ── a page ──────────────────────────────────────────────────────────────────────────────────────────────────

    def read(
        self, spans: list[str], blocks: list[int], sections: list[int], heads: list[int | None]
    ) -> list[list[tuple[int, int, Target]]]:
        """For each code span, in order, the stretches of its text that link, as (start, end, target). `blocks`
        and `sections` number the paragraph (or item, or row) and the `##` section each span is in; `heads` gives
        the block of the header row for a span in a table's body."""
        self.blocks, self.sections, self.heads = blocks, sections, heads
        self.paths: list[tuple[int, str]] = []
        self.packages: list[tuple[int, str]] = []
        self.by_block: dict[int, list] = {}
        self.by_section: dict[int, list] = {}
        self._near: dict[int, tuple] = {}
        self.params: dict[int, set] = {}  # block -> the lowercase names written as a call's arguments in it
        out: list = [None] * len(spans)
        pending: list[tuple[int, list[Tok]]] = []
        for span, text in enumerate(spans):
            whole = self._whole(text, span)
            if isinstance(whole, list):
                out[span] = whole
                continue
            toks = [whole] if whole else tokens(text)
            for tok in toks:
                self._strong(tok)
                if tok.role == "arg" and tok.text[0].islower():
                    self.params.setdefault(blocks[span], set()).add(tok.text)
                named = tok.target or tok.fallback
                for decl in (named.decl,) if named and named.decl and named.member is None else ():
                    self.by_block.setdefault(blocks[span], []).append((span, decl))
                    self.by_section.setdefault(sections[span], []).append((span, decl))
            pending.append((span, toks))
        for span, toks in pending:
            for tok in toks:
                if tok.target is None:
                    self._weak(tok, span, toks)
            out[span] = [(t.start, t.end, t.target) for t in toks if t.target]
        return out
