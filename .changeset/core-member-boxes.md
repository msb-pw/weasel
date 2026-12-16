---
'@weasel-js/core': minor
---

`drawnBoundsOf` and `drawnAabbOf` take `memberBoxes`, a map a container's members' boxes are kept in.

Pass one map to a reader that asks for a container's box and then for its members': each member is measured once. Make a new
map after an edit.

<!-- entry: api -->
