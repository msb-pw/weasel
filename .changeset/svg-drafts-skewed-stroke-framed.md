---
'@weasel-js/svg': patch
---

`svgNodesToKitDrafts` draws a stroked path under a skew or uneven scale as SVG does, its width, ends, dashes and trim stretched with it.

Such a path's draft keeps the group transform in its pose (`rotation` and `transform`), with its geometry and stroke as they were before it, rather than baking the transform into the path and giving the stroke its mean width. `svgClipBinder` places a moving `d` and scales a moving stroke width in that frame. A `readLottie` import of a skewed or unevenly scaled shape layer now matches lottie-web. A path with no stroke, and one under a transform that turns, moves and scales evenly, is still baked.

<!-- entry: fix data visual -->
