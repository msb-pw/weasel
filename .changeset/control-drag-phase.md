---
'@weasel-js/routing': minor
---

A `ControlDrag` with `phase: 'capture'` takes a press ahead of the drags inside its root.

Use it for a drag a modifier picks over whatever was pressed, such as a Cmd-drag that moves a control by its own slider. A press its `begin` declines goes on to what is inside.

```ts
{ id: 'cell.move', label: 'Move', opens: 'travel', phase: 'capture',
  begin: (press) => (modHeld(press.event) ? moveRun(press) : null) }
```

<!-- entry: new api -->
