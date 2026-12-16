---
"@weasel-js/registry": minor
---

`Reflectable.replace` changes one registrant's value where it stands, live or shadowed.

```ts
const next = store.replace(key, registrant, value);
```

It keeps the registrant's place, source, rank, and fallback mark, and returns the new registrant, or `undefined` when the old one was gone.

<!-- entry: api -->
