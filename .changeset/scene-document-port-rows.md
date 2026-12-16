---
'@weasel-js/diagram-formats': patch
'@weasel-js/diagram': minor
---

A chart saved or exported from a scene keeps port rows, empty slots and the spacing of the shapes that hold them.

`DiagramNode.fixed` records them, since such a shape is never laid out again.

<!-- entry: fix api data -->
