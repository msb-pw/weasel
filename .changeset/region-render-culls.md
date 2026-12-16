---
'@weasel-js/core': minor
'@weasel-js/pdf': patch
'@weasel-js/export': patch
---

Rendering a region to pixels, PNG or PDF draws only what reaches the region, not the whole scene.

What reaches in from outside, such as a stroke, an effect or overflowing text, is still drawn. A render with its own
`drawOne` can pass `paintBounds`, where that callback's output for a node can reach, and skip painting the rest:

```ts
renderSceneToPixels({ scene, sourceRect, scale, drawOne, paintBounds: (node, pose) => boxOf(node, pose) });
```

<!-- entry: rank=5 perf api -->
