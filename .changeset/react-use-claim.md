---
"@weasel-js/react": minor
---

`useClaim` holds a component's place in a slot made by registry's `createClaims` while it is mounted.

```tsx
useClaim(claims, value);
useClaim(claims, value, { raise: true });
```

A new `value` keeps the component's place among the other owners, or with `raise` makes it the newest. `claims` of `null` claims nothing.

<!-- entry: api -->
