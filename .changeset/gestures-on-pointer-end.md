---
'@weasel-js/gestures': minor
---

`onPointerEnd(down, end)` calls `end` once, when the pointer that made a press is released or canceled.

Another pointer's release is not it, and it listens on the pressed element's own document. It is for code that needs only
the end of a press; follow a drag with `openPointerSession`.

```tsx
onPointerDown={(e) => { stop.current = onPointerEnd(e.nativeEvent, () => setPressed(false)); }}
```

<!-- entry: api -->
