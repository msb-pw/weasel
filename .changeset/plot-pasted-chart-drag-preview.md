---
'@weasel-js/plot': minor
---

Dragging a value on a pasted or duplicated chart previews its marks following the pointer.

A mark's trait keeps its key (`plotMark.key`), and the drag matches marks by it, so the preview holds whatever ids a chart's marks were given. `plotMarkKeyOf(node)` answers a mark node's key.

<!-- entry: fix api data -->
