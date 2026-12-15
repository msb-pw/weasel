---
'@weasel-js/ui': minor
'@weasel-js/gestures': minor
---

`KeyCap` and `KeyLegend` take a `name`, what a screen reader says for the key, in place of a symbol's built-in name or for a legend with none.

```tsx
<KeySequence keys={[{ label: '⌁', name: 'Lightning' }, { label: 'K' }]} />
```

<!-- entry: api -->
