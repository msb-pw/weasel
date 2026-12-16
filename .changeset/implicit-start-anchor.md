---
'@weasel-js/geom': minor
'@weasel-js/stroke': patch
'@weasel-js/renderer': patch
---

A path that opens with a curve and no `M` measures, trims, and places points along that first curve as it would with the `M` written out.

Its implicit start carries the anchor id `IMPLICIT_ANCHOR` in a polyline's or mesh's `anchorA`/`anchorB`, exported from `@weasel-js/geom/tessellate`. A reader of per-anchor values (colors, widths) looks up `anchorSlot(id)`, which answers anchor 0 for the implicit start.

<!-- entry: fix api -->
