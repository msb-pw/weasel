---
'@weasel-js/core': minor
---

`<SceneViewCanvas>` takes `tiles`, keeping scene layers as tile pyramids as `<SceneCanvas>` does.

`tiles={{ backdrop: {} }}` draws that layer from tiles the view bakes for itself, so zooming a detached view of a large
scene redraws only what is missing. `tileBudget` bounds what the view bakes a frame and holds; each view of a scene has
its own, 256 MiB of tiles unless `bytes` says less.

<!-- entry: rank=5 new api -->
