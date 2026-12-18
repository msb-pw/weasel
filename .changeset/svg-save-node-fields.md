---
'@weasel-js/svg': minor
---

A saved SVG document reopens with each node's `pickable`, `units`, `lod` and container `layout`, and each group's own box.

`addSvgDrafts` finds a layout in the scene's registry by the key it was saved under. Its new `onWarn` hears of a key the scene does not have. `svgDraftSpecs` takes the registry as `registry`:

```ts
svgDraftSpecs(drafts, { layer, composition: scene.composition, registry: scene.registry, onWarn: console.warn });
```

A field at its default writes nothing.

<!-- entry: rank=3 new api data -->
