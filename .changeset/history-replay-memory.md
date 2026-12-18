---
'@weasel-js/history': minor
---

An op can carry a `replayMemory`: what its owner remembers of it between replays. The history saves it as `SerializedOp.state`, gives it back on a restore, and hands it to the op's counterpart in a coalesced entry.

```ts
const op: Op = { name, args, apply, invert, replayMemory: { save, load, pass } };
```

A snapshot without `state` still restores, and `load` is then given `undefined`.

<!-- entry: api data -->
