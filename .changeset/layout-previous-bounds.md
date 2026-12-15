---
'@weasel-js/core': minor
---

A layout strategy is handed the bounds a resized container's children were arranged in, as `LayoutContainer.previousBounds`

The layout pass sets it when the edit, or the pass arranging the container's parent, changed the container's size or place since its children were last arranged; a strategy reads which slot or cell each child holds against it and places the child in `bounds`. A `SceneArrivalHandler` gets a fourth argument, `before`: each changed container's stored pose from when the edit first changed it.

<!-- entry: api -->
