---
'@weasel-js/routing': minor
---

A `ControlDragRun` is told why it ended: released, released unseen, clicked, backed out of with Escape, or lost.

`end` takes it as a third argument, a `ControlDragEnd`. A run whose click means something, or that only Escape puts back, reads it there.

```ts
end(how, release, why) {
  if (why === 'click') pick(row);
  else if (why === 'escape') seek(began);
}
```

<!-- entry: new api -->
