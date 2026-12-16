---
'@weasel-js/core': minor
---

`sceneContentBounds` leaves out what a clip cuts away, once told a container's box apart from its children's.

```ts
const { boxOf, ...boxes } = contentBoxes(drawnBoundsScene(scene), worldPoses(scene));
sceneContentBounds(scene, boxOf, undefined, boxes);
```

`contentBoxes` answers it as `ownBoxOf`, and takes `paints` for a scene whose groups are painted by another `drawOne`.
`sceneContentBounds` also takes `scale`, and `planeOf` for boxes in the camera's world. Without `ownBoxOf` a clipping
container's box counts whole; the copies it draws are cut either way.

<!-- entry: api -->
