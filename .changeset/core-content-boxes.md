---
'@weasel-js/core': minor
---

`contentBoxes` answers a container's box, and what its children cover apart from it.

```ts
const { boxOf, childrenBoxOf } = contentBoxes(drawnBoundsScene(scene), worldPoses(scene));
sceneContentBounds(scene, boxOf, undefined, { childrenBoxOf });
```

`sceneContentBounds` takes the second as an option, and reads it in place of boxing each child of a container that draws
copies. Without it, it boxes them through `boxOf` as it did.

<!-- entry: api -->
