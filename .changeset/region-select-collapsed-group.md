---
'@weasel-js/core': minor
'@weasel-js/editing': minor
---

A marquee or lasso takes a group drawn as one box as one item, as a click does

It used to take the members level of detail had hidden. A node drawn as nothing at this zoom is left out. Only the canvas's own view reads what it drew; a region select in a `<CanvasView>` still tests every node in full.

A custom region dep passes the answer on from the canvas's pickers:

```ts
hitTestRect(scene, bounds, regionPickOptions(view, alphaOf, canvas.pick.lodFor(view)));
```

<!-- entry: behavior api -->
