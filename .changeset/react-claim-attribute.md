---
"@weasel-js/react": minor
---

`claimAttribute` sets an attribute several owners share on one element, and gives it back when the last lets go.

```ts
const claim = claimAttribute(el, 'inert', '');
claim.release();
```

The newest claim's value shows, and `set` and `raise` work as on any registry `Claim`. A value something else writes while the attribute is claimed is left alone by a release.

<!-- entry: api -->
