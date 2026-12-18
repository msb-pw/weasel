---
'@weasel-js/svg': patch
---

Saving an SVG document reports what of a node will not reopen: copies, derived geometry, unregistered layouts, and layers.

A `strict` save refuses on each of these. A region export says nothing of them.

<!-- entry: fix behavior -->
