---
'@weasel-js/core': minor
'@weasel-js/editing': minor
'@weasel-js/path-tools': patch
---

The pen's and the spiro tool's rubber band ends where a click would land with the modifiers held.

It moves when Ctrl or Shift goes down or up, under a still pointer. A tool of your own reads the modifiers the same way,
from the canvas's `heldModifiers` dep:

```ts
const follower = createPointerFollower(track);
follower.follow(deps.pointer, deps.heldModifiers);
snaps.trail(deps.snap, at, origin, snapMods({ modifiers: follower.held()!.get() }));
```

A host without `<SceneCanvas>` publishes it with `useDepSource('heldModifiers', () => held)`, `held` from
`useHeldModifiers()`.

<!-- entry: fix api -->
