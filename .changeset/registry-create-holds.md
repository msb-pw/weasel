---
"@weasel-js/registry": minor
---

`createHolds` keeps a key until everyone holding it has let go.

```ts
const watched = createHolds<Element>((el) => {
  observer.observe(el);
  return () => observer.unobserve(el);
});
const release = watched.hold(el);
```

`begin` runs on a key's first hold, and what it returns runs when the last hold is released. Each release ends its own hold once. `has`, `keys`, and `size` read what is held.

<!-- entry: api -->
