"""Rewrap the guide's ragged prose paragraphs to the column the chapters use.

Typora keeps a paragraph's source line breaks where they were, so an edit there leaves one long line beside short
ones. This rewraps only plain paragraphs that are ragged (a line past the width, or one that stops well short while
the next word would fit), and leaves everything else alone: fences, headings, lists, tables, admonitions, HTML,
snippet includes and paragraphs with hard breaks.

    uv run python reflow.py [--check] [--width N] [file.md ...]   (default: every content/*.md)
"""

import argparse
import re
import sys
from pathlib import Path

WIDTH = 115
SLACK = 25
OVER = 12  # agents wrap a little past the width; only rewrap a paragraph that runs well over it
FENCE = re.compile(r"^\s*(```|~~~)")
# Lines that are not paragraph text, and words that would change meaning if they began a line.
SPECIAL = re.compile(r"^(\s|#|>|\||<|!!!|\?\?\?|--8<--|[-+*]\s|\d+[.)]\s|\[\^|:|\{|=+\s*$|-+\s*$)")
RISKY_START = re.compile(r"^(#+|>|\||<|[-+*]|\d+[.)]|=+|-+|!!!|\?\?\?)$")
# Code spans and links stay on one line: a break inside one is legal markdown but hard to read and edit.
UNBREAKABLE = re.compile(r"`[^`]*`|\[[^\]]*\]\([^)]*\)")
GLUE = "\x00"
# Generated (status.md) or one footer line per entry by design (glossary.md).
SKIP = {"status.md", "glossary.md"}


def words_of(text):
    glued = UNBREAKABLE.sub(lambda m: m.group().replace(" ", GLUE), text)
    return [w.replace(GLUE, " ") for w in glued.split()]


def wrap(words, width):
    lines, cur = [], ""
    for w in words:
        if not cur:
            cur = w
        elif len(cur) + 1 + len(w) <= width or RISKY_START.match(w):
            cur += " " + w
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def ragged(lines, width):
    for i, line in enumerate(lines):
        if len(line) > width + OVER and " " in line:
            return True
        if i + 1 < len(lines):
            nxt = lines[i + 1].split(" ", 1)[0]
            if len(line) < width - SLACK and len(line) + 1 + len(nxt) <= width:
                return True
    return False


def reflow(text, width):
    out, para, fenced, front = [], [], False, False
    src = text.split("\n")

    def flush():
        if para and not any(l.endswith(("  ", "\\")) for l in para) and ragged(para, width):
            out.extend(wrap(words_of(" ".join(para)), width))
        else:
            out.extend(para)
        para.clear()

    for n, line in enumerate(src):
        if n == 0 and line == "---":
            front = True
        if front:
            out.append(line)
            front = not (n > 0 and line == "---")
            continue
        if FENCE.match(line):
            flush()
            fenced = not fenced
            out.append(line)
        elif fenced or not line.strip() or (not para and SPECIAL.match(line)) or (para and SPECIAL.match(line)):
            flush()
            out.append(line)
        else:
            para.append(line)
    flush()
    return "\n".join(out)


def main():
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--check", action="store_true", help="list ragged files and exit 1; change nothing")
    ap.add_argument("--width", type=int, default=WIDTH)
    ap.add_argument("files", nargs="*", type=Path)
    args = ap.parse_args()
    files = args.files or sorted(
        f for f in (Path(__file__).parent / "content").glob("*.md") if f.name not in SKIP
    )
    changed = []
    for f in files:
        before = f.read_text()
        after = reflow(before, args.width)
        if after != before:
            changed.append(f)
            if not args.check:
                f.write_text(after)
    for f in changed:
        print(f"{'ragged' if args.check else 'rewrapped'}: {f}")
    sys.exit(1 if args.check and changed else 0)


if __name__ == "__main__":
    main()
