---
'@weasel-js/core': minor
---

`useScene` and `createScene` take `pages`, so a scene can start paged, with its initial nodes on its pages.

`pages` is an `InitialPages`: a `PagesDoc` with `createPageRun`'s `layer` and `pasteboard`. The page run is added ahead of `initial` and outside history, so an initial node can name a page as its parent and the scene opens with nothing to undo.

```ts
const scene = useScene({
  systemLayers: [{ id: 'ink' }],
  pages: { pages: [{ id: 'p1', width: 600, height: 300 }], pasteboard: true },
  initial: [{ parent: asNodeId('p1'), kind: 'mark', layer: 'ink', pose, data }],
});
```

<!-- entry: new api -->
