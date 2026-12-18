---
"@weasel-js/registry": minor
---

`createClaims` keeps one slot for several owners: the newest one's value shows, and leaving uncovers the one beneath.

```ts
const palette = createClaims<Palette>();
const mine = palette.claim(warm);
mine.set(cool);   // change this owner's value where it stands
mine.raise();     // make it the newest
mine.release();   // leave
palette.current();
```

`all` reads every owner's value, oldest first, and `subscribe` hears each change.

<!-- entry: api -->
