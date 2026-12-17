---
'@weasel-js/paint': minor
'@weasel-js/stroke': minor
'@weasel-js/renderer': minor
'@weasel-js/core': minor
---

A stroke can carry its own marker as data, with nothing registered.

`MarkerRef` takes a `drawing`, used whatever the marker registry holds under the key. It is saved, copied, undone and
sent to a render worker with the stroke. `markerOf(ref)` answers what a reference draws, carried or registered, and the
node inspector shows a carried one as "Custom".

```ts
const stroke: Stroke = { paint: { color: '#000' }, width: 2, markerEnd: { key: 'tip', drawing: { d: 'M0 0L-3 1L-3 -1Z', inset: 3 } } };
```

<!-- entry: rank=5 new api -->
