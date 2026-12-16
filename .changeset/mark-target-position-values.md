---
'@weasel-js/labkit': minor
---

A mark goes stale when the instrument's state moves the picture under it, through a target's `positionValues`.

`positionDependsOn` names config paths. `positionValues` hands over anything else the picture's position was worked out from, by name:

```ts
targets: (state) => [
  { id: 'route', ref, content, positionDependsOn: ['style'], positionValues: { from: state.from, to: state.to } },
]
```

<!-- entry: new api -->
