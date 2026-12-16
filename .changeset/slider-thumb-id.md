---
'@weasel-js/ui': minor
---

A `Slider` thumb can carry an `id`, and a drag follows it when the list is reordered or changes length

```tsx
<Slider thumbs={[{ id: 'in', value: 20 }, { id: 'out', value: 60 }]} min={0} max={100} onInput={setThumbs} onChange={save} />
```

Without ids a drag holds its thumb's index, and ends as canceled if the list changes length.

<!-- entry: rank=5 new api -->
