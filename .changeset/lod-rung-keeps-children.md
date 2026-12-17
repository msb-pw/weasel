---
'@weasel-js/core': minor
---

A level-of-detail rung that skips a node's children can keep some of them, with `Rung.keeps`.

It names which children are still drawn, over the rung's own paint. They count as part of the node: a press, a snap or an id read on one answers for the node.

```ts
{ id: 'header', fromPx: 24, children: 'skip', keeps: (node) => [`${node.id}/title`] }
```

<!-- entry: new api -->
