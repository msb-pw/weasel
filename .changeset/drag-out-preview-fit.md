---
'@weasel-js/editing': patch
---

Dragging a child out of a container that sizes itself with `fit` previews the arrangement the drop leaves behind

The preview runs the source's `depart`, and when it has none or it declines, `fit` before `childPoses`, as the layout pass does on release.

<!-- entry: fix -->
