---
'@weasel-js/gestures': minor
---

`ownMatches`, `ownClosest` and `instanceRootOf` tell a widget's own elements from those of another of its kind nested in it.

```ts
// The bars of this dock, and none of a dock in its workspace.
const bars = ownMatches(dock, '[data-bar]', '[data-dock-root]');
// The bar of this dock a press landed in.
const bar = ownClosest(dock, event.target, '[data-bar]', '[data-dock-root]');
```

<!-- entry: api -->
