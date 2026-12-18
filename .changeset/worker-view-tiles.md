---
'@weasel-js/core': minor
---

A render worker's scene layers can be kept as tiles, with `tiles` on `<SceneViewCanvas worker>` and `<SceneCanvas worker>`.

`tiles={{ backdrop: {} }}` has the worker bake that layer through its own renderer, a few tiles a frame under
`tileBudget`. The options are `WorkerTileOptions`, the fields of `TileOptions` that are data: the worker's copy of the
scene says where the layer reaches and what changed. A host that is not React passes both to `startSceneRenderWorker`.

<!-- entry: rank=5 new api -->
