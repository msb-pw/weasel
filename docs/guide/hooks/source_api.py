"""Where a declaration sits in the published API reference.

The reference is the site's package pages (apps/shared/packageRoutes.ts), built from TypeDoc's JSON for each
published package: `#pkg/<package>/reference/<export>` for an export of the package's root entry, and
`#pkg/<package>/reference/<module>/<export>` for one of a subpath entry (`@weasel-js/geom/booleans`). So a
declaration has a page when an entry of its own package exports its name, which this reads from the entry's
source: its own declarations, its `export { ... }` lists, and whatever its `export * from './x'` lines reach.
An export marked `@internal` has none (TypeDoc leaves it out), nor has an entry TypeDoc does not document.
"""
import re

STAR = re.compile(r"^export \* from '(\.[^']+)'", re.M)
STAR_AS = re.compile(r"^export \* as (\w+) from", re.M)
LIST = re.compile(r"^export (?:type )?\{([^}]*)\}", re.M)
# typedoc/packageOptions.mjs: `exports` keys that are not API a consumer imports types from.
NOT_DOCUMENTED = ("test-seams", "internal")


class Reference:
    def __init__(self, index, read):
        self.idx = index
        self._read = read
        self._names: dict[str, frozenset] = {}
        self.modules: dict[str, list[tuple[str, str, str]]] = {}  # package directory -> (module, package, file)
        for specifier, file in index.entries.items():
            _, package, *module = specifier.split("/")
            directory = "/".join(file.split("/")[:2])
            source = file.endswith((".ts", ".tsx")) and not file.endswith(".d.ts")
            documented = source and not (module and module[0] in NOT_DOCUMENTED)
            if directory in index.unpublished or not documented:
                continue
            self.modules.setdefault(directory, []).append(("/".join(module), package, file))
        for modules in self.modules.values():
            modules.sort(key=lambda m: m[0] != "")  # the root entry first

    def names(self, file: str) -> frozenset:
        """Every name a module exports, its own and the ones it passes on from the files beside it."""
        if file in self._names:
            return self._names[file]
        self._names[file] = frozenset()  # a cycle answers nothing more
        text = self._read(file)
        found = {d.name for d in self.idx.declared_in(file) if d.exported}
        found.update(STAR_AS.findall(text))
        for group in LIST.findall(text):
            for item in group.split(","):
                words = item.replace("type ", "", 1).split()
                if words:
                    found.add(words[-1])
        base = file.rpartition("/")[0]
        for relative in STAR.findall(text):
            parts = base.split("/")
            for step in relative.split("/"):
                if step == "..":
                    parts.pop()
                elif step != ".":
                    parts.append(step)
            stem = "/".join(parts)
            for other in (f"{stem}.ts", f"{stem}.tsx", f"{stem}/index.ts", f"{stem}/index.tsx"):
                if other in self.idx.tracked:
                    found |= self.names(other)
                    break
        self._names[file] = frozenset(found)
        return self._names[file]

    def entry(self, specifier: str) -> str | None:
        """The page of an entry point: a package's overview, or a subpath module's index."""
        file = self.idx.entries.get(specifier)
        directory = "/".join(file.split("/")[:2]) if file else None
        _, package, *module = specifier.split("/")
        if not any(m[0] == "/".join(module) for m in self.modules.get(directory, ())):
            return None
        return f"{package}/reference/{'/'.join(module)}" if module else package

    def page(self, decl) -> str | None:
        """The reference page of a declaration, as the address after `#pkg/`; None when it has none."""
        if decl.internal:
            return None
        for module, package, file in self.modules.get("/".join(decl.file.split("/")[:2]), ()):
            if decl.name in self.names(file):
                return f"{package}/reference/{module + '/' if module else ''}{decl.name}"
        return None
