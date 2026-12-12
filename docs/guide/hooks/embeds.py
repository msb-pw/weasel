"""Turns a ```weasel-embed fence into a live embed of the Boxes app (apps/guide-boxes).

    ```weasel-embed
    chapter: 2
    height: 200
    ```

The iframe's src is set by assets/embeds.js: the built app beside the site, or the dev server under dev:guide.
"""
import html
import re

FENCE = re.compile(r"^```weasel-embed[ \t]*\n(.*?)^```[ \t]*$", re.M | re.S)
KEYS = {"chapter", "height", "caption"}


def _embed(body: str, page: str) -> str:
    opts: dict[str, str] = {}
    for line in body.strip().splitlines():
        key, _, value = line.partition(":")
        key = key.strip()
        if key not in KEYS:
            raise ValueError(f"{page}: weasel-embed takes {sorted(KEYS)}, not {key!r}")
        opts[key] = value.strip()
    if "chapter" not in opts:
        raise ValueError(f"{page}: weasel-embed needs a chapter")
    height = int(opts.get("height", "240"))
    query = html.escape(f"chapter={int(opts['chapter'])}&embed")
    caption = f"<figcaption>{html.escape(opts['caption'])}</figcaption>" if "caption" in opts else ""
    return (
        f'<figure class="guide-embed">'
        f'<iframe data-embed="{query}" height="{height}" loading="lazy" title="Boxes, chapter {opts["chapter"]}"></iframe>'
        f"{caption}</figure>"
    )


def on_page_markdown(markdown, page, **_):
    return FENCE.sub(lambda m: _embed(m.group(1), page.file.src_uri), markdown)
