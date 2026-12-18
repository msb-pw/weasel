---
'@weasel-js/clock': minor
---

`ClockHandle.runTo(elapsed)` plays a clock forward to a time in frames nothing shows, and leaves it paused exactly there.

A clock that is not seekable reaches a time this way. `step` is the most ms a frame covers (default `ClockSpec.step`), `speed` the rate it runs at, and `line: 'end'` stands it at the end of a pass rather than the start of the next, as in `seek`.

```ts
const handle = createClock({ duration: 400, loop: true, seekable: false, step: 16 });
handle.runTo(800, { line: 'end' }); // pass 1, phase 1
```

<!-- entry: new api -->
