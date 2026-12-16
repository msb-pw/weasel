---
'@weasel-js/react': minor
---

`relayRef(ref, value, release?)` forwards what a component's own callback ref receives to a ref prop and returns the cleanup to detach it.

Return its result from the callback ref: React 19 then detaches through it, running `release` and the cleanup a forwarded callback ref returned; React 18's call with `null` writes `null` into the ref.

```tsx
const setCanvas = useCallback((el: HTMLCanvasElement | null) => {
  own.current = el;
  return relayRef(ref, el, () => { own.current = null; });
}, [ref]);
```

<!-- entry: api -->
