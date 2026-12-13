---
'@weasel-js/labkit': minor
---

A canvas instrument hears a tap on its picture through `canvas.onTap(world, ctx)`, at the world point the press landed on.

The camera's `tap` gesture (on by default) always reported where a press released without dragging landed, but a trial's canvas handed it to nobody. Turn it off per instrument with `canvas.gestures: { tap: false }`.

<!-- entry: new api -->
