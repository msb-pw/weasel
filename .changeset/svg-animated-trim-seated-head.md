---
'@weasel-js/svg': patch
---

The CSS and SMIL writers skip, with a warning, a trim on a filled path with a seated arrowhead. Such a path is written as its fill and its cut shaft, and the trim's dash went on the group around them.

<!-- entry: fix data -->
