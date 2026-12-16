---
'@weasel-js/core': minor
---

`sceneContentBounds` can box some nodes instead of the whole scene, and count the layers you name.

```ts
sceneContentBounds(scene, boxOf, poseOf, {
  of: selection.get(),                        // default: the roots
  layerDraws: (layer) => !annotations.has(layer), // default: the layers the scene shows
});
```

The box holds what the nodes draw in every copy, their own and those of the containers above them.

<!-- entry: api -->
