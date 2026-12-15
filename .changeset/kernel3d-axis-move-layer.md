---
'@weasel-js/kernel3d': minor
---

The axis move works on a `<SceneCanvas>`: put its `layer` in the canvas's `layers` and its `contribution` among its `ambient` entries.

`createAxisMove(world, opts).layer` draws the selection's axis arrows in screen space and is hit on one as that axis's handle, so a drag on an arrow moves the selection along it, up included.

```tsx
const axisMove = useMemo(() => createAxisMove(world, { selection }), [world, selection]);
<SceneCanvas ambient={[axisMove.contribution]} layers={{ scene, axes: { layer: axisMove.layer } }} … />
```

<!-- entry: new api -->
