---
'@weasel-js/pdf': patch
---

A PDF export draws text set in a face with no font file or outlines through the raster hook as an image.

A canvas-tier face set by name is the common case; the face is reported once as a `font` diagnostic.

<!-- entry: fix visual -->
