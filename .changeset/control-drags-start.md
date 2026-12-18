---
'@weasel-js/routing': minor
---

`useControlDrags` answers a function that starts a drag from a press any handler hears.

Pass it the event and the drags to offer it to; it says whether one began. The drag belongs to the root, so it outlives the element pressed.

```tsx
const start = useControlDrags(list, []);
const grip = (id: string) => ({ onPointerDown: (e: React.PointerEvent) => { start(e, [rowDrag(id)]); } });
```

<!-- entry: new api -->
