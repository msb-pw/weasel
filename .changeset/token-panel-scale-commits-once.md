---
'@weasel-js/ui': minor
---

A `TokenPanel` scale slider commits once per drag for a caller that passes only `onChange`, and draws the drag itself

To follow a drag as it moves, pass `onInput`, and `onScaleInput` for a generated scale. The same handlers can serve both:

```tsx
<TokenPanel tokens={tokens} onInput={write} onChange={write} />
```

<!-- entry: behavior -->
