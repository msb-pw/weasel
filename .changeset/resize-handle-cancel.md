---
'@weasel-js/ui': minor
---

`ResizeHandle` takes `onCancel`, and every canceled drag puts the pane back

Escape, a canceled pointer, the window losing focus, an unmount, or a release back where the drag began sends the starting size to `onInput` and then calls `onCancel`, never `onChange`. A caller that shadows a stored size while the drag runs drops the shadow there too:

```tsx
<ResizeHandle value={dragged ?? stored} onInput={setDragged} onChange={save} onCancel={() => setDragged(null)} min={200} max={600} />
```

An arrow key pressed during a drag does nothing.

<!-- entry: rank=5 api behavior -->
