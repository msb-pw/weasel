"""Links the guide's code names to their source.

Every name in an inline `code` span that the code defines becomes a link to where: a package's export
(`createScene`), a member of one (`scene.setPose(id, pose)` links `scene` and `setPose`; a bare `id` links to the
field of the type named beside it), an id the source declares (`clipboard.copy`), a package or one of its entry
points (`@weasel-js/core/ops`), a file (`packages/geom/src/index.ts`), a `--wzl-*` property, an npm script. The
links sit inside the `code`, one per name, so a span can hold several. Which declaration a name means is
source_resolve.py's; what the packages declare is source_index.py's. Code inside a link or a fence is left alone.

A link goes to GitHub, at the newest commit origin/main also has, so the line it names is the line GitHub
shows. A name with a page in the published API reference (source_api.py) carries that page's address too, and
assets/source-links.js adds a switch to the header that sends links there instead. Under `dev:guide` each link
also carries the working tree's line where that differs, and the switch offers the editors on this machine.

A link whose text does not say where it goes (`id`, `'hotkey'`) says so on hover: `ActionDispatch.id`.

A link to a declaration in a `.tsx` file, or in a file that imports a value from React (a type-only import does
not count), carries the React mark (a cyan atom, drawn by `assets/extra.css`), so a hook or a component stands out
beside the plain functions around it. In a JSX tag the mark goes before the bracket: the atom, then `<SceneCanvas>`.
A page that is React throughout sets `react: true` in its front matter instead: its title carries the mark, at the
end, and its names do not repeat it. (A heading takes the mark by hand: `## Hooks { .react }`.)

`node scripts/guide-unlinked.mjs` counts the spans this left with no link.
"""
import html
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from source_index import ROOT, Index  # noqa: E402
from source_resolve import Page, Target  # noqa: E402

REPO = "https://github.com/orochi235/weasel"
NAMED = re.compile(r"@weasel-js/([a-z0-9-]+)")
STEP = re.compile(r"\bboxes/src/steps/([\w-]+)/")
TAG = re.compile(r"(<[^>]+>)")
BLOCK = re.compile(r"<(p|li|tr|dt|dd|h[1-6]|table|thead|/table|/thead)[\s>]")
REACT_MARK = '<span class="guide-react" role="img" aria-label="React"></span>'
REACT_HEADING_MARK = '<span class="guide-react guide-react--heading" role="img" aria-label="React"></span>'
REACT_HEADING = re.compile(r'(<(h[1-4])\b[^>]*\bclass="(?:[^"]* )?react(?: [^"]*)?"[^>]*>)(.*?)(</\2>)', re.S)

_serving = False
_index = Index()


def on_startup(command, **_):
    global _serving
    _serving = command == "serve"


def on_pre_build(config, **_):
    _index.refresh()


def _is_react(target: Target, badge: bool) -> bool:
    is_declaration = target.decl is not None and target.member is None and target.key and target.key[0] == "d"
    return badge and is_declaration and (target.file.endswith(".tsx") or target.file in _index.react)


def _anchor(text: str, target: Target, react: bool) -> str:
    file, line = target.file, target.line
    pushed = _index.pushed_line(file, line, target.key)
    kind = "tree" if file in _index.directories else "blob"
    href = f"{REPO}/{kind}/{_index.sha[:12]}/{file}" + (f"#L{pushed}" if pushed else "")
    attrs = f' class="guide-src{" guide-src--react" if react else ""}" href="{html.escape(href)}"'
    if target.title:
        attrs += f' title="{html.escape(target.title)}"'
    if _serving and line and line != pushed:
        attrs += f' data-line="{line}"'
    page = target.api or (target.decl and _index.reference.page(target.decl))
    if page:
        attrs += f' data-api="{html.escape(page)}"'
    return f"<a{attrs}>{html.escape(text, quote=False)}</a>"


def _linked(text: str, found: list, badge: bool) -> str:
    out, at = [], 0
    for start, end, target in found:
        before = text[at:start]
        react = _is_react(target, badge)
        bracket = re.search(r"</?$", before) if react else None
        if bracket:
            # A JSX tag takes the mark outside its brackets: the atom, then `<Name>`.
            out.append(html.escape(before[: bracket.start()], quote=False))
            out.append(REACT_MARK + html.escape(bracket.group(), quote=False))
            react = False
        else:
            out.append(html.escape(before, quote=False))
        out.append(_anchor(text[start:end], target, react))
        at = end
    out.append(html.escape(text[at:], quote=False))
    return "".join(out)


def link_names(content: str, meta: dict, markdown: str) -> str:
    """A page's HTML with every code name linked. `meta` is its front matter, `markdown` its source."""
    names = _index.packages
    own = [f"packages/{name}" for name in meta.get("packages", [])]
    named = list(dict.fromkeys(
        names[f"@weasel-js/{m}"] for m in NAMED.findall(markdown or "") if f"@weasel-js/{m}" in names
    ))
    steps = {f"apps/guide-boxes/src/steps/{m}" for m in STEP.findall(markdown or "")}
    parts = TAG.split(content)
    at, texts, blocks, sections, heads = [], [], [], [], []
    shut = 0  # depth inside <a> or <pre>, where code is left alone
    block = section = 0
    head = None  # the block of the header row of the table we are in
    in_head = False
    for i, part in enumerate(parts):
        if not part.startswith("<"):
            continue
        if part.startswith(("<a ", "<a>", "<pre")):
            shut += 1
        elif part in ("</a>", "</pre>"):
            shut -= 1
        elif part == "<code>":
            if not shut and i + 2 < len(parts) and parts[i + 2] == "</code>":
                text = html.unescape(parts[i + 1])
                if html.escape(text, quote=False) == parts[i + 1]:
                    at.append(i + 1)
                    texts.append(text)
                    blocks.append(block)
                    sections.append(section)
                    heads.append(None if in_head else head)
        else:
            m = BLOCK.match(part)
            tag = m.group(1) if m else None
            if tag in ("thead", "/thead"):
                in_head = tag == "thead"
            elif tag in ("table", "/table"):
                head = None
            elif tag:
                block += 1
                if tag == "tr" and in_head:
                    head = block
                elif tag == "h2":
                    section += 1
    page = Page(_index, own, named, sorted(steps) if len(steps) == 1 else [])
    badge = not meta.get("react")
    for i, text, found in zip(at, texts, page.read(texts, blocks, sections, heads)):
        if found:
            parts[i] = _linked(text, found, badge)
    return "".join(parts)


def on_page_content(content, page, **_):
    if page.meta.get("react"):
        content = content.replace("<h1 ", '<h1 class="react" ', 1)
    return _mark_headings(link_names(content, page.meta, page.markdown))


def _mark_headings(content: str) -> str:
    """Put the mark at the end of a `.react` heading's text, before its permalink."""
    def mark(m):
        body = m.group(3)
        link = body.find('<a class="headerlink"')
        at = link if link >= 0 else len(body)
        return m.group(1) + body[:at] + REACT_HEADING_MARK + body[at:] + m.group(4)
    return REACT_HEADING.sub(mark, content)


def on_post_page(output, **_):
    """Tell the page where the API reference is published, and under dev:guide where the checkout is, so links can
    open in an editor. A built site never says the second."""
    meta = f'<meta name="guide-api-reference" content="{html.escape(_index.site)}">'
    if _serving:
        meta += f'<meta name="guide-source-root" content="{html.escape(ROOT)}">'
    return output.replace("</head>", f"{meta}</head>", 1)
