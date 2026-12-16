---
'@weasel-js/ui': patch
---

`CurveEditor` keeps a change made to its other points while one is dragged

A cancel puts back only the dragged point, and removing that point ends the drag as canceled.

<!-- entry: fix -->
