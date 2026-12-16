---
'@weasel-js/svg': patch
---

The SVG export draws a path's stroke under a skewed or unevenly scaled pose stretched with the path, as the canvas draws it

`svgLeafFromKit` keeps such a pose's frame as the path's `frame`, and `serializeSvg` writes a `frame` as the element's `transform`, its `d`, paints, and stroke in the frame. `svgTextOutlines` keeps a skewed or unevenly scaled text's frame on its stroked glyph paths too.

<!-- entry: fix data visual -->
