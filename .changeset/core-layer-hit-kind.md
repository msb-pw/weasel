---
'@weasel-js/core': minor
---

A registered layer's `hitTest` can name the kind its hit is routed as, with `LayerHit.kind`, in place of `layer:<id>`.

A package whose bindings match a kind of their own can then take presses through a layer on a `<SceneCanvas>` as it does through a dispatcher's `affordanceAt` elsewhere. Omitted, the kind is `layer:<id>` as before.

<!-- entry: api -->
