---
'@weasel-js/diagram-formats': patch
---

Writing Graphviz DOT warns of everything it drops.

It now reports pins, reorder axes, padding, gaps and vertical alignment, rows' own fonts, header colors, marker sizes, label placement, container sizes, diagram types, and places it cannot write because another shape has none. A value at its default is not reported.

<!-- entry: fix -->
