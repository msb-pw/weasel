"""Gives the guide the kit's own color tokens, so its colors follow weasel's theme.

packages/theme/src/generated/tokens.css keys its dark and light values on `data-wzl-mode`; Material keys its two
schemes on `data-md-color-scheme`. This writes the kit's `:root` block and its mode blocks into the site as
assets/weasel-tokens.css, each mode block under the scheme that shows it (`slate` is dark, `default` is light).
assets/theme.css then states Material's variables in those tokens.
"""
import os
import re

from properdocs.structure.files import File

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
TOKENS = "packages/theme/src/generated/tokens.css"
SHEET = "assets/weasel-tokens.css"
COMMENT = re.compile(r"/\*.*?\*/", re.S)
BLOCK = re.compile(r"^([^\s{}][^{}]*?)\s*\{\n(.*?)\n\}", re.M | re.S)
SCHEMES = {"dark": "slate", "light": "default"}


def sheet() -> str:
    with open(os.path.join(ROOT, TOKENS), encoding="utf-8") as f:
        text = COMMENT.sub("", f.read())
    out = [f"/* Written by docs/guide/hooks/theme.py from {TOKENS}. */"]
    for selector, body in BLOCK.findall(text):
        selectors = [s.strip() for s in selector.split(",")]
        mode = next((m for m in SCHEMES if f"[data-wzl-mode='{m}']" in selectors), None)
        if selectors != [":root"] and not mode:
            continue
        # Only the tokens: the kit's `color-scheme` is Material's to set, and its `--wzl\.mode\=` switches are for
        # the kit's own stylesheets.
        rows = [row for row in body.split("\n") if row.lstrip().startswith("--wzl-")]
        if rows:
            target = f'[data-md-color-scheme="{SCHEMES[mode]}"]' if mode else ":root"
            out.append(f"{target} {{\n" + "\n".join(rows) + "\n}")
    return "\n\n".join(out) + "\n"


def on_files(files, config, **_):
    files.append(File.generated(config, SHEET, content=sheet()))
    return files
