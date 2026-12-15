---
'@weasel-js/ui': minor
---

A roving `Bar` takes `rovingItems`, a selector for the elements its arrow keys move between.

The default is every button on the bar, `'button, [role="button"]'`. A bar holding a control with buttons of its
own narrows it to leave them that control's:

```tsx
<Bar label="Tools" roving rovingItems="[data-tool]">…</Bar>
```

<!-- entry: api -->
