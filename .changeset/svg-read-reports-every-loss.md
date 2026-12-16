---
'@weasel-js/svg': patch
---

An SVG import names each property and attribute it drops, such as `filter`, `mask`, `mix-blend-mode` and `paint-order`, once for the whole file.

A default says nothing, and neither does what only an editor reads. Importers that show `warnings` to a user will show more of them.

<!-- entry: fix behavior -->
