---
'@weasel-js/labkit': minor
---

A `canvas` instrument can take marks on its own canvas, and export it, with a target that names only a world rect.

`canvas` is the part of the world marks are placed in and an export shows; `ground` is laid under the layers in an export.

```ts
annotations: {
  targets: () => [{ id: 'picture', canvas: { x: 0, y: 0, width: 460, height: 340 }, ground: '#161b22' }],
}
```

An export draws the layers the trial shows, wherever its camera is. A target's `base(scale)` is now told the export's output pixels per unit. `targets` may answer either kind of target, so code that calls it checks for `ref` before reading it.

<!-- entry: new api -->
