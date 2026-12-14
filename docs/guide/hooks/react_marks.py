"""The React mark on headings and in the sidebars.

A page whose front matter says `react: true` takes the mark at the end of its title, and so does a heading marked
`{ .react }`. Wherever the sidebars list one of those (the site nav for a page, the table of contents for a heading),
the entry takes the mark at the end too. The mark on a linked name in code is source_links.py's.
"""

import posixpath
import re

MARK = '<span class="guide-react guide-react--heading" role="img" aria-label="React"></span>'
HEADING = re.compile(r'(<(h[1-4])\b([^>]*\bclass="(?:[^"]* )?react(?: [^"]*)?"[^>]*)>)(.*?)(</\2>)', re.S)
HEADING_ID = re.compile(r'\bid="([^"]+)"')
# A nav or toc entry: its link (or, for the page being read, its label) and the title inside it.
ENTRY = re.compile(
    r'(<(a|label)\b([^>]*\bclass="md-nav__link[^"]*"[^>]*)>(?:(?!</?(?:a|label)\b).)*?<span class="md-ellipsis">)'
    r"(.*?)(</span>)",
    re.S,
)
HREF = re.compile(r'\bhref="([^"]+)"')

_pages: set[str] = set()  # urls of pages that are React throughout
_headings: dict[str, set[str]] = {}  # page url -> ids of its headings marked React


def on_pre_build(**_):
    _pages.clear()
    _headings.clear()


def on_page_content(content, page, **_):
    url = page.url.strip("/")
    if page.meta.get("react"):
        _pages.add(url)
        content = content.replace("<h1", '<h1 class="react"', 1)
    ids = set()

    def mark(m):
        found = HEADING_ID.search(m.group(3))
        if found:
            ids.add(found.group(1))
        body = m.group(4)
        link = body.find('<a class="headerlink"')
        at = link if link >= 0 else len(body)
        return m.group(1) + body[:at] + MARK + body[at:] + m.group(5)

    content = HEADING.sub(mark, content)
    _headings[url] = ids
    return content


def on_post_page(output, page, **_):
    here = page.url.strip("/")

    def mark(m):
        attrs = m.group(3)
        href = HREF.search(attrs)
        if href:
            target, _, fragment = href.group(1).partition("#")
            if target:
                url = posixpath.normpath(posixpath.join(page.url or "", target)).strip("/").removeprefix(".")
            else:
                url = here
            react = fragment in _headings.get(url, ()) if fragment else url in _pages
        else:
            react = 'for="__toc"' in attrs and here in _pages
        if not react:
            return m.group(0)
        return m.group(1) + m.group(4).rstrip() + MARK + m.group(5)

    head, sep, body = output.partition('<div class="md-content"')
    return ENTRY.sub(mark, head) + sep + body if sep else output
