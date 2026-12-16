---
'@weasel-js/core': minor
'@weasel-js/renderer': minor
---

A pick ranks a container above its children where it paints over them, as a group's label does

`pickWalk` asks its source what a node paints over its children (`PickSource.overOf`). A source given a `lod` reads it from the view's record, `LodState.paintedOver`, which the scene walk fills. `topmostOf` still prefers a child to its own container, so a plain click on a label selects as it did. `commandsBox(commands)` in `@weasel-js/renderer` answers the box draw commands can paint.

<!-- entry: fix api -->
