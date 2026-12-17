---
'@weasel-js/font': minor
---

PDF and SVG exports embed a variable font's named instance as that instance, where a PDF used to draw its text as outlines.

The face's `embedding()` answers a static TrueType font cut to the instance's coordinates, under the instance's PostScript name. An instance whose outlines are in `CFF2` still has no embedding.

<!-- entry: new -->
