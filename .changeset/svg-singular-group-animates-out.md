---
'@weasel-js/svg': minor
---

An imported SMIL group whose own transform is singular, such as `scale(0)`, animates its shapes out of it to full size.

Each shape under such a group carries its geometry through the transforms above the group as `SvgPathNode.unbaked`, and its mark draft as `unbaked`, for the clip binder to move.

<!-- entry: fix api visual -->
