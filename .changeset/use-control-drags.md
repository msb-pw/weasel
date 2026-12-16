---
'@weasel-js/routing': minor
---

`useControlDrags` runs a DOM control's pointer drags as actions on a dispatcher of its own, with no provider above it.

Each `ControlDrag` is asked at the press, in order, and the first to begin has the pointer until it is released. `editRun` drives an edit from `@weasel-js/ui-input` with one, placing the release point before it commits.

```tsx
useControlDrags(root, [{
  id: 'knob.turn', label: 'Turn', opens: 'press',
  begin: () => {
    const edit = edits.begin();
    return edit && editRun(edit, (at) => valueAt(at.x));
  },
}]);
```

<!-- entry: rank=5 new api -->
