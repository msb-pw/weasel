---
'@weasel-js/ui': minor
---

A boolean `PropertyField` given `onClear` holds "not set" as a third state, its checkbox stepping from not set to on, to off, and back.

Not set draws as the mixed mark rather than a dimmed box. A `switch` or `toggle` control ignores `onClear`.

```tsx
<PropertyField kind="boolean" label="Grid" value={grid} onChange={setGrid} onClear={() => setGrid(undefined)} />
```

<!-- entry: new api -->
