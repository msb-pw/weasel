"""Reads one TypeScript source file for what it declares at the top level.

It is a line scanner, not a parser: it trusts the repo's formatting (a top-level declaration starts in column
one, its members sit two spaces in), which holds for everything Biome or ESLint has touched. source_index.py
runs it over every file under packages/*/src.
"""
import re
from dataclasses import dataclass, field

DECLARATION = re.compile(
    r"^(export )?(?:declare |default |async |abstract )*"
    r"(function|const|let|class|interface|type|enum|namespace)\*?\s+([A-Za-z_$][\w$]*)"
)
# `export { a, b as c };` with no `from`: names a file declares bare and exports afterward.
EXPORT_LIST = re.compile(r"^export (?:type )?\{([^}]*)\};?$")
MEMBER = re.compile(
    r"^  (?:(?:readonly|static|public|abstract|async|declare|override|get|set) )*"
    r"(?:'([^']+)'|\"([^\"]+)\"|([A-Za-z_$][\w$]*))\??(?=[(<:,;=]| [={]|$)"
)
# A key of an object type written on one line: `{ kind: 'a'; x?: number }`.
INLINE_MEMBER = re.compile(r"[{;,(]\s*(?:readonly )?([A-Za-z_$][\w$]*)\??:")
# A member of an object type inside a longer alias (`Omit<...> & {`, one arm of a union), up to six spaces in.
NESTED_MEMBER = re.compile(r"^ {2,6}(?:readonly )?([A-Za-z_$][\w$]*)\??(?=[:(])")
TYPE = re.compile(r"\b[A-Z][A-Za-z0-9_$]*\b")
PIECE = re.compile(r"=>|[A-Za-z_$][\w$]*|[<>{}]")
# Generic types that stand for their argument: `Omit<CanvasProps, 'layers'>` has CanvasProps's members.
WRAPPERS = frozenset("Omit Pick Partial Readonly Required NonNullable Promise Array ReadonlyArray Extract Exclude".split())
STRING = re.compile(r"'([^'\\\n]{1,80})'")
ID = re.compile(r"\bid: '([^'\\\n]{1,80})'")
QUOTED_KEY = re.compile(r"^\s+'([^'\\\n]{1,80})':")
CONSTANT = re.compile(r"=\s*'([^'\\\n]{1,80})'(?: as const)?;$")
NOT_MEMBERS = {"constructor", "return", "private", "protected", "case", "default"}


@dataclass(slots=True, eq=False)
class Decl:
    """A top-level declaration."""

    name: str
    file: str
    line: int
    kind: str  # function, const, let, class, interface, type, enum, namespace
    exported: bool = True
    # The types whose members reach it: what an interface extends, what an alias joins, the types a function's
    # signature or a constant's annotation names.
    refs: list = field(default_factory=list)
    members: dict = field(default_factory=dict)  # name -> (line, type names on that line)
    literals: dict = field(default_factory=dict)  # string literal -> line
    id: str | None = None  # the value of its own `id:` member
    internal: bool = False  # its doc comment says `@internal`


def outer(text: str) -> list[str]:
    """The type names a stretch of a declaration names itself, not as another's type argument or inside an
    inline object type: `B` and `D` of `extends B<C>, D`."""
    names: list[str] = []
    stack: list[int] = []
    depth, last = 0, ""
    for m in PIECE.finditer(text):
        t = m.group()
        if t in "<{":
            stack.append(0 if t == "<" and last in WRAPPERS else 1)
            depth += stack[-1]
        elif t in ">}":
            if stack:
                depth -= stack.pop()
        elif depth == 0 and t[0].isupper() and t not in WRAPPERS and t != "=>":
            names.append(t)
        last = t
    return names


def _mode(kind: str, tail: str) -> str | None:
    """What the lines under a declaration's first line hold, from how that line ends."""
    if kind in ("interface", "class", "enum", "namespace"):
        return "members" if tail.endswith("{") else None if tail.endswith(("}", ";")) else "head"
    if kind == "type":
        return "members" if tail.endswith("{") else None if tail.endswith(";") else "union"
    if kind == "function":
        return None if ")" in tail and tail.endswith(("{", ";")) else "params"
    if "=>" in tail:
        return None
    if tail.endswith("({") and re.search(r"=\s*(?:async\s*)?\(\{$", tail) or tail.endswith(("(", "<")):
        return "params"
    return "members" if tail.endswith("{") else None


def scan(file: str, text: str) -> tuple[list[Decl], list[tuple[str, int, int, Decl | None]]]:
    """A source file's top-level declarations, and the strings it declares as (string, line, rank, declaration it
    is inside): rank 0 for an `id:` or a constant's value, 1 for a quoted key."""
    decls: dict[str, Decl] = {}
    strings: list[tuple[str, int, int, Decl | None]] = []
    cur: Decl | None = None
    top: Decl | None = None  # the declaration the line is inside, whatever its lines hold
    internal = False  # a doc comment since the last declaration said `@internal`
    mode: str | None = None
    for n, row in enumerate(text.split("\n"), 1):
        if not row:
            continue
        first = row[0]
        m = DECLARATION.match(row) if first in "efcitlnda" else None
        if m or (first == "e" and row.startswith("export ")):
            cur = None
            if not m:
                listed = EXPORT_LIST.match(row)
                for item in listed.group(1).split(",") if listed else ():
                    local = item.replace("type ", "", 1).split()
                    if local and local[0] in decls:
                        decls[local[0]].exported = True
                continue
            kind, name = m.group(2), m.group(3)
            rest = row[m.end():]
            tail = rest.rstrip()
            cur = top = decls.setdefault(name, Decl(name, file, n, kind, bool(m.group(1))))
            cur.internal, internal = internal, False
            cur.refs.extend(t for t in outer(rest) if t != name)
            if "'" in rest:
                for s in STRING.findall(rest):
                    cur.literals.setdefault(s, n)
                constant = CONSTANT.search(tail) if kind == "const" else None
                if constant:
                    strings.append((constant.group(1), n, 0, cur))
            if ":" in rest and kind == "type":
                for key in INLINE_MEMBER.findall(rest):
                    cur.members.setdefault(key, (n, ()))
            mode = _mode(kind, tail)
            if mode is None:
                cur = None
        elif cur is not None:
            if first == " ":
                if mode == "members":
                    if row[1:2] == " " and row[2:3] not in " /*":
                        m = MEMBER.match(row)
                        name = m and (m.group(1) or m.group(2) or m.group(3))
                        if name and name not in NOT_MEMBERS:
                            cur.members.setdefault(name, (n, tuple(TYPE.findall(row[m.end():]))))
                            if "'" in row:
                                for s in STRING.findall(row):
                                    cur.literals.setdefault(s, n)
                                if name == "id" and cur.id is None:
                                    own = ID.search(row)
                                    cur.id = own.group(1) if own else None
                    elif "'" in row and cur.kind in ("interface", "type") and row.lstrip()[:1] not in "/*":
                        for s in STRING.findall(row):
                            cur.literals.setdefault(s, n)
                elif mode == "head":
                    cur.refs.extend(outer(row))
                    if row.rstrip().endswith("{"):
                        mode = "members"
                elif mode == "union":
                    code = "" if row.lstrip()[:1] in "/*" else row.split(" //", 1)[0]
                    for s in STRING.findall(code):
                        cur.literals.setdefault(s, n)
                    for key in INLINE_MEMBER.findall(code):
                        cur.members.setdefault(key, (n, ()))
                    m = NESTED_MEMBER.match(code)
                    if m:
                        cur.members.setdefault(m.group(1), (n, tuple(TYPE.findall(code[m.end():]))))
                    else:
                        cur.refs.extend(outer(code))
                    if row[2:3] != " " and row.rstrip().endswith(";"):
                        cur = None
                else:  # params
                    cur.refs.extend(outer(row))
            elif mode == "head":
                cur.refs.extend(outer(row))
                mode, cur = ("members", cur) if row.rstrip().endswith("{") else (None, None)
            elif first in "})>":
                if mode == "params":
                    cur.refs.extend(outer(row))
                if first != ">":
                    cur = None
        if "@internal" in row and row.lstrip()[:1] in ("*", "/"):
            internal = cur is None
        if "id: '" in row:
            m = ID.search(row)
            if m:
                strings.append((m.group(1), n, 0, top))
        elif "':" in row:
            m = QUOTED_KEY.match(row)
            if m:
                strings.append((m.group(1), n, 1, top))
    return list(decls.values()), strings
