---
'@weasel-js/core': minor
'@weasel-js/guides': minor
'@weasel-js/measure': minor
---

Snapping offers only what the view draws at its zoom: a node at level of detail `none`, or inside a collapsed group, is no target.

A source of your own asks with `drawnAs(id)` on what `collect` and `angles` are handed: the rung the node is drawn at, or `null` for one not drawn. One that keeps its targets between frames keys them on `drawnGeneration` too, which moves when an answer may have.

```ts
*collect(q) {
  for (const id of candidates) if (q.drawnAs?.(id) !== null) yield* targetsOf(id);
}
```

<!-- entry: api behavior -->
