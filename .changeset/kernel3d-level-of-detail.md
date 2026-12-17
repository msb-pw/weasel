---
'@weasel-js/kernel3d': minor
'@weasel-js/core': minor
---

A 3D scene takes level of detail: `drawnNodes3d` gives your renderer each node at the size the camera sees it.

It reads `node.lod`, a painter's ladder and `collapseBelowPx`, as the 2D canvas does. A container folds to one box around all it holds, and a node too small to show is left out. Put a `LodState` on the world as `lod`, and picks, marquees and snaps answer for what was drawn: a folded container takes the hits on its box.

```ts
const world = { scene, viewport, lod: createLodState() };
for (const { node, pose, rung, box } of drawnNodes3d(world, { dpr })) draw(node, pose, rung, box);
```

`pixelsPerUnitAt(viewport, box)` is the measure behind it, and `pixelsPerUnitThrough` takes any view-projection, a parallel one included. In core, `createLodWalk` takes a `sizeOf` and a `pixelsPerUnitAt`, and `drawnParts`, `partsAtRung` and `drawnAsIn` are exported for a host that walks the scene itself.

<!-- entry: rank=5 new api -->
