---
'@weasel-js/svg': patch
---

An SVG import reads a shape's size, place, outline and `transform` where a stylesheet or `style` attribute sets them.

`@supports (transform: …)` now holds for a transform the import reads.

<!-- entry: fix visual -->
