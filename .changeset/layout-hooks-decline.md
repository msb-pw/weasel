---
'@weasel-js/core': major
---

A layout strategy's `arrive` and `depart` can decline a call by answering `undefined`

The layout pass then arranges the container as it would for a strategy without that hook: `fit` or `childPoses`, once, over every child the edit left. Strategies that never answer `undefined` act as before. Code that calls a strategy's `depart` or `arrive` itself now handles `undefined`:

```ts
const left = (layout.depart?.(container, staying, departed) ?? layout.fit?.(container, staying))?.poses
  ?? layout.childPoses(container, staying);
```

<!-- entry: breaking api -->
