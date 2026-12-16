---
'@weasel-js/ui': patch
---

A `CurveEditor` press canceled before it moves anything calls no `onCancel`

The same holds for a custom curve layer whose press commits nothing. `onCancel` follows an edit that changed something first.

<!-- entry: behavior -->
