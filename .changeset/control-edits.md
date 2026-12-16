---
'@weasel-js/ui-input': minor
---

`createControlEdits` runs a control's edits: what `onInput`, `onChange` and `onCancel` are sent, however each one ends

It has no React and no DOM, so a DOM control and one drawn on a canvas keep the same rules. `begin(part)` opens an edit of one part of the value, `input` previews it, and `commit` or `cancel` ends it; a commit that changed nothing is a cancel, and a cancel puts back the exact start.

```ts
const edits = createControlEdits({ value: () => value, callbacks: () => props, refuses: () => disabled, redraw });
const drag = edits.begin({ read: (v) => v.x, write: (v, x) => ({ ...v, x }) });
drag?.input(14);
drag?.commit(15);
```

<!-- entry: rank=5 new api -->
