---
'@weasel-js/routing': minor
'@weasel-js/core': minor
'@weasel-js/editing': patch
'@weasel-js/labkit': patch
---

`batchToolOptions` writes several tool options as one change, so a paint swap or reset reaches a store's subscribers once

```ts
batchToolOptions(values, () => {
  values.set('shared', 'fill', fill);
  values.set('shared', 'stroke', stroke);
});
```

A `ToolOptionValues` of your own can take an optional `batch(write)`; without one, each `set` is still heard on its own.

<!-- entry: api fix -->
