---
'@weasel-js/ui': minor
---

`SidebarPanel` takes `easeFold`, which runs each fold on an animator in place of folding at once.

It is handed the panel's openness as an animator's target and the end the fold goes to:

```tsx
<SidebarPanel title="Layers" defaultCollapsed easeFold={(fold) => animator.tween({ ...fold, ms: 200 })}>…</SidebarPanel>
```

A reader who asked for less motion gets the fold at once.

<!-- entry: rank=5 new api -->
