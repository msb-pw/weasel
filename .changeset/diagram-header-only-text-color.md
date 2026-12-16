---
'@weasel-js/diagram': patch
'@weasel-js/diagram-formats': patch
---

A diagram shape whose only text row is its header keeps its own text color through export and `diagramColorOf`.

A shape with no row below its header to paint the color in, a collapsed class box or one with no fields, now holds it on its trait as `textColor`, which `diagramScene` and `setDiagramColor` write and `documentFromScene` reads back.

<!-- entry: fix data -->
