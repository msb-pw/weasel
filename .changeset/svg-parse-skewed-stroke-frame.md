---
'@weasel-js/svg': minor
---

`parseSvg` reads a stroke under a skew or uneven scale as SVG draws it, stretched with the shape, and keeps that transform as the path's `frame`

`SvgPathNode.frame` is the transform the stroke is drawn under. `path` and `fill` stay in the document's coordinates and `stroke` is the frame's own carried through it at its mean scale, so code that ignores `frame` draws what it drew before. `framedContentOf(node)` gives the path, fill, and stroke in the frame. `svgNodesToKitDrafts` keeps the frame in the draft's pose, and `svgBoundsOf` measures the stroke in it. The warning that such a stroke takes the uniform part of its width is gone.

<!-- entry: rank=5 fix api data visual -->
