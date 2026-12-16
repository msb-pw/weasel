---
'@weasel-js/ui': minor
---

A toast can carry a button, with `action: { label, onPress }` in its options.

Pressing it runs `onPress` and dismisses the toast. The toast still goes after `ttlMs`, so one that must be answered sets `ttlMs: null`.

```ts
toast('Layer deleted', { action: { label: 'Undo', onPress: () => history.undo() } });
```

<!-- entry: new api -->
