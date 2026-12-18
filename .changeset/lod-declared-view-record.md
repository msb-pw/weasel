---
'@weasel-js/core': minor
---

A press on a canvas with a `<CanvasView>` at another zoom lands on what the view under it draws.

Each view keeps its own level-of-detail record, `LodState.within(viewId)` inside the canvas's, and a press, a region select and a snap in a view read that one.

<!-- entry: fix api -->
