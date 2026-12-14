"""The header's Ontology / Reference / Guide strip: the section a page is about, in each of the three forms.

The ontology lists every section, the reference writes one out per page, and a guide chapter teaches several. So:

- a reference page links to its section's ontology entry and to the chapter that teaches it;
- a chapter links to the first section it is the first to teach, and to the first of its sections whose reference
  page is written;
- the ontology links to the section scrolled into view, which assets/views.js follows from the map this writes
  into that page.

A form that does not have the section yet shows as a disabled segment. Pages about no section (the home page, the
outline, the glossary) link to the three front pages.

Which chapters teach a section comes from the outline's tables (outline.md, the "Ontology" column). When several
do, the section's chapter is the one whose title shares the most words with the section's, and the earliest of
those: History is taught by "Ops" and by "History and undo", and links to the second. Which page writes a section
out comes from the reference pages' titles (`# 2.4 History`).
"""
import html
import json
import os
import posixpath
import re

from markdown.extensions.toc import slugify

# A section's heading, less any attribute list (`{ .react }`) after it.
SECTION = re.compile(r"^### (\d+\.\d+) (.+?)(?:[ \t]*\{[^}]*\})?[ \t]*$", re.M)
REFERENCE_TITLE = re.compile(r"^# (\d+\.\d+) ", re.M)
OUTLINE_ROW = re.compile(r"^\| \[\d+\. ([^\]]*)\]\(([\w.-]+\.md)\) \|.*\|([^|]*)\|[ \t]*$", re.M)
WORD = re.compile(r"[a-z]{4,}")
ANCHOR = re.compile(r"ontology\.md#([\w-]+)")
PALETTE = '<form class="md-header__option" data-md-component="palette">'
FORMS = ("Ontology", "Reference", "Guide")
MISSING = (None, "This section's reference page is not written yet", "No chapter teaches this section yet")

_map: dict = {}


def _read(docs_dir: str, path: str) -> str:
    with open(os.path.join(docs_dir, path), encoding="utf-8") as f:
        return f.read()


def on_nav(nav, config, files, **_):
    docs = config["docs_dir"]
    url = lambda path: files.get_file_from_path(path).url  # noqa: E731
    anchors = {}  # section number -> its anchor on the ontology page
    words = {}  # section number -> the words of its title
    for number, title in SECTION.findall(_read(docs, "ontology.md")):
        anchors[number] = slugify(f"{number} {title}".replace("`", ""), "-")
        words[number] = set(WORD.findall(title.lower()))
    numbers = {anchor: number for number, anchor in anchors.items()}

    written = {}  # section number -> reference page url
    by_page = {}  # page src path -> the sections it is about, first the one its links follow
    for file in files.documentation_pages():
        if file.src_uri.startswith("reference/"):
            title = REFERENCE_TITLE.search(_read(docs, file.src_uri))
            if title and title.group(1) in anchors:
                written[title.group(1)] = file.url
                by_page[file.src_uri] = [title.group(1)]

    teaches = {}  # section number -> its chapter
    shared = {}  # section number -> how many title words that chapter shares with it
    rows = OUTLINE_ROW.findall(_read(docs, "outline.md"))
    for title, chapter, cell in rows:
        title_words = set(WORD.findall(title.lower()))
        by_page[chapter] = [numbers[a] for a in ANCHOR.findall(cell) if a in numbers]
        for number in by_page[chapter]:
            overlap = len(title_words & words[number])
            if overlap > shared.get(number, -1):
                teaches[number], shared[number] = chapter, overlap
    for chapter, sections in by_page.items():
        if chapter in teaches.values():
            sections.sort(key=lambda n: teaches[n] != chapter)

    _map.update(
        fronts=(url("ontology.md"), url("reference/index.md"), url("index.md")),
        anchors=anchors,
        written=written,
        teaches={number: url(chapter) for number, chapter in teaches.items()},
        by_page=by_page,
    )
    return nav


def _relative(target: str, page_url: str) -> str:
    """A site url (`reference/02-foundations/`, `ontology/#anchor`) as a link from a page."""
    path, _, fragment = target.partition("#")
    link = posixpath.relpath(path or ".", page_url or ".") + "/"
    return link + (f"#{fragment}" if fragment else "")


def _targets(number: str | None) -> list[str | None]:
    """Where each form has a section, as site urls; the three front pages when there is no section."""
    if number is None:
        return list(_map["fronts"])
    return [
        f"{_map['fronts'][0]}#{_map['anchors'][number]}",
        _map["written"].get(number),
        _map["teaches"].get(number),
    ]


def _strip(page) -> str:
    src = page.file.src_uri
    current = 0 if src == "ontology.md" else 1 if src.startswith("reference/") else None if src == "glossary.md" else 2
    sections = _map["by_page"].get(src, [])
    targets = _targets(sections[0] if sections else None)
    if current == 2 and sections:
        # A chapter teaches several sections: link to the first of them that has a reference page.
        targets[1] = next((_map["written"][n] for n in sections if n in _map["written"]), None)
    cells = []
    for i, (form, target) in enumerate(zip(FORMS, targets)):
        if i == current:
            cells.append(f'<a href="{html.escape(_relative(page.url, page.url))}" aria-current="page">{form}</a>')
        elif target is None:
            cells.append(f'<a aria-disabled="true" title="{MISSING[i]}">{form}</a>')
        else:
            cells.append(f'<a href="{html.escape(_relative(target, page.url))}">{form}</a>')
    return f'<nav class="guide-views" aria-label="This section as">{"".join(cells)}</nav>'


def _status(page) -> str:
    """The header's link to the status page, which is not in the nav."""
    if page.file.src_uri == "status.md":
        return '<a class="guide-status" aria-current="page">Status</a>'
    return f'<a class="guide-status" href="{html.escape(_relative("status/", page.url))}">Status</a>'


def on_post_page(output, page, **_):
    extra = _strip(page) + _status(page)
    if page.file.src_uri == "ontology.md":
        # Each section's reference page and chapter, as links from the ontology page, for views.js to follow.
        follow = {
            anchor: [t and _relative(t, page.url) for t in _targets(number)[1:]]
            for number, anchor in _map["anchors"].items()
        }
        fronts = [_relative(t, page.url) for t in _map["fronts"][1:]]
        data = json.dumps({"sections": follow, "fronts": fronts, "missing": MISSING[1:]}).replace("</", "<\\/")
        extra += f'<script type="application/json" id="guide-views-map">{data}</script>'
    return output.replace(PALETTE, extra + PALETTE, 1)
