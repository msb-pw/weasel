---
'@weasel-js/ui': patch
---

`GradientHandles` and `MeshHandles` no longer call `onCancel` for a press canceled before it moved

Nothing was sent for such a press, so there is nothing to close.

<!-- entry: behavior -->
