---
'@weasel-js/core': minor
'@weasel-js/editing': patch
---

A layout strategy can tell which scene a container is in from `LayoutContainer.sceneKey`

`sceneKey` is an opaque object, one per scene and the same on every call, set by the layout pass, the move action, and container scroll; `sceneKeyOf(scene)` answers it for code that calls a strategy itself. A container's `id` is unique only within its scene, so a strategy that keeps state per container keys it by both.

<!-- entry: api -->
