"""The guide's two fences: live embeds of the Boxes app, and figures weasel draws to SVG.

A ```weasel-embed fence becomes a live embed of the Boxes app (apps/guide-boxes):

    ```weasel-embed
    chapter: 2
    height: 200
    ```

The iframe's src is set by assets/embeds.js: the built app beside the site, or the dev server under dev:guide.

A ```weasel-figure fence holds a Mermaid diagram, with an optional caption after the fence's name:

    ```weasel-figure "How a change reaches the screen"
    flowchart LR
      action --> ops --> history
    ```

It becomes an <img> of figures/<hash>.svg, which scripts/guide-figures.mjs draws with weasel's diagram packages.
"""
import hashlib
import html
import os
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


FIGURE = re.compile(r"^```weasel-figure([^\n]*)\n(.*?)^```[ \t]*$", re.M | re.S)


def figure_key(source: str) -> str:
    """The name scripts/guide-figures.mjs writes a figure under: the hash of its trimmed source."""
    return hashlib.sha1(source.strip().encode()).hexdigest()[:12]


def _figure(info: str, source: str, page, docs_dir: str) -> str:
    key = figure_key(source)
    if not os.path.exists(os.path.join(docs_dir, "figures", f"{key}.svg")):
        raise ValueError(f"{page.file.src_uri}: figure {key} is not drawn; run `npm run figures:guide`")
    caption = info.strip().strip('"')
    depth = page.url.count("/") if page.url else 0
    src = f"{'../' * depth}figures/{key}.svg"
    alt = html.escape(caption or "Figure")
    cap = f"<figcaption>{html.escape(caption)}</figcaption>" if caption else ""
    return f'<figure class="guide-figure"><img src="{src}" alt="{alt}">{cap}</figure>'


def on_page_markdown(markdown, page, config, **_):
    markdown = FIGURE.sub(lambda m: _figure(m.group(1), m.group(2), page, config["docs_dir"]), markdown)
    return FENCE.sub(lambda m: _embed(m.group(1), page.file.src_uri), markdown)
