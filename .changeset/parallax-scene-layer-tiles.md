---
'@weasel-js/core': minor
---

A parallax scene layer named in `tiles` is drawn from tiles, which a pan slides.

`TileOptions.plane` is how: it answers the view a layer's own plane is seen through, and the layer's tiles are kept in
that plane's world, its `draw` told so by `dims.inPlane`. A layer that draws layers of its own sets `tilesWithin` and
passes `dims.tiles` to `drawOneLayer`, whose last argument is new.

<!-- entry: rank=5 new api -->
