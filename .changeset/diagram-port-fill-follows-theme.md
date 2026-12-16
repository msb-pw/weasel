---
'@weasel-js/diagram': minor
---

A diagram port `fill` that reads the theme repaints on a light/dark switch, with no edit to the scene.

A `fill` function is now asked at each paint rather than once per scene change. The new `fillChanged` option on
`createPortLayer` and `createDiagramPortsContribution` tells the layer when to repaint:

```ts
createDiagramPortsContribution({
  participants,
  fill: () => ({ paint: { color: chromeColorOf(canvasEl, '--wzl-accent', '#7ba7c7') } }),
  fillChanged: (fn) => watchThemeOf(() => canvasEl, fn),
});
```

<!-- entry: fix api -->
