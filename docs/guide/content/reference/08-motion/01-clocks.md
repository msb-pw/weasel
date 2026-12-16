---
packages: [clock]
---

# 8.1 Clocks

A **clock** is a run of time: a position, `elapsed` in milliseconds, moved by a signed `rate` across one pass or
many, which a frame loop syncs once a frame. A paused clock stands still, a negative rate plays it backward, a ramp
moves the rate over real time, and a seek moves the position without running anything forward. Whatever plays on a
clock (an animator, a simulation, a lab's trial) advances when the clock moves, so the clock's pause, rate, seeking,
and visibility gating govern it.

| Import | Carries | Needs |
|---|---|---|
| `@weasel-js/clock` | `createClock`, `clockPosition`, `declaredSpeed`, and `CLOCK_SPEEDS`; `shownInPass`, `seekInPass`, `holdAt`, and `holdPosition`; `createClockRegistry`; `readingAt`, `nextReading`, and `holdEndOf`; and the types `Clock`, `ClockHandle`, `ClockSpec`, `ClockPosition`, `ClockedMix`, `PlayheadHold`, `HeldPosition`, `ClockRegistry`, `ClockEntry`, `ClockTarget`, `Reading`, and `ReadingOptions`. | No React and no DOM. |
| `@weasel-js/clock/react` | `useClockLoop`. | React (`>=18`), an optional peer the root entry does not need. |

The package depends on `@msb235/blits` (pinned exactly), `@weasel-js/history`, `@weasel-js/registry`, and
`@weasel-js/react`. Its manifest's `weasel.tier` is `base`.

A clock runs on blits, the animation kernel: each clock holds a blits `transport`, which keeps its time and rate,
and the pass arithmetic is blits' `passAt`, `phaseAt`, and `passesOf`. The animator, which can run on a clock, is
[§8.2](02-the-animator.md); a simulation on a clock,
[§8.8](08-simulation.md); presenting a lab,
[§8.6](06-presentation.md) and [§13.2](../13-app-frames/02-labs.md). The store a
clock registry is built on is [§2.3](../02-foundations/03-registries.md), and `useVisibleRaf`, the frame loop that
stops while unseen, is [§4.4](../04-drawing/04-the-paint-loop.md#usevisibleraf).

## Making a clock

`createClock(spec: ClockSpec, at?: ClockPosition): ClockHandle` opens a clock from its declaration and, for a run
reopened, from where it stood. `at`'s `duration`, `origin`, and `loop`, where present, win over the spec's, its
`elapsed` is clamped to the run, and its `ramp` carries on.

### `ClockSpec`

Every time is in milliseconds. A **pass** is one stretch of `duration` ms; the **run** is every pass together,
`duration` times the number of passes.

| Field | Default | Meaning |
|---|---|---|
| `duration` | endless | ms per pass. Omitted, the run never ends and `Clock.duration` reads `Infinity`. |
| `loop` | `false` | Passes: `true` endless, `false` one, `n` that many. A fraction ends partway through the last pass, and a run makes at least one. |
| `rate` | `0` | The signed rate it opens at; `0` opens paused. Also the rate `reset` returns to. |
| `start` | `0` | Where a new run opens, clamped to the run, or `'end'`, the end of its last pass. A reopened run opens where it stood. |
| `origin` | `0` | The time `elapsed` 0 is shown as. Display only: nothing in the run moves with it. |
| `speed` | `declaredSpeed(spec)` | The unsigned speed a transport plays a paused clock at. |
| `speeds` | `CLOCK_SPEEDS` | The unsigned speeds a transport offers. Sorted ascending on the clock. |
| `seekable` | `true` | `false` for a clock whose state is built up by running: no seek, no negative rate, and a new span keeps `elapsed` (clamped) rather than the pass and the time within it. |
| `step` | none | ms a frame when the host runs the clock forward with nothing shown, which is how a still of a clock that is not seekable reaches its time. Omitted, such a still stays where the clock opens. |
| `mix` | none | `(transport) => ClockedMix`: makes a blits mix on the clock's own transport, so the mix's time is `elapsed` and scrubbing and reverse reach it. |
| `keep` | see below | ms back from `elapsed` a clock with a `mix` can seek. Ignored without a `mix`. |
| `rates` | | Typed `never`: the 1.x name of `speeds`, so a 1.x spec fails to compile. |

`CLOCK_SPEEDS` is `[0.25, 0.5, 1, 2, 4]`. `declaredSpeed(spec)` is `spec.speed`, else `|spec.rate|`, else `1`.

**With a `mix`**, the transport keeps a history and the mix keeps none of its own; a seek backward restores it,
and a seek further back than `keep` lands on the earliest time kept. `keep` defaults to the run's length when the
run ends, else two passes, else one minute; `Infinity` keeps it all. `ClockedMix` asks only `now` of the blits mix,
and the mix must be made on the transport it is given.

`createClock` throws a `RangeError` for a `duration` that is not positive, a `rate` or `origin` that is not
finite, a negative `rate` on a clock that is not seekable, an empty `speeds` or one holding a value that is not
finite and positive, a `speed` that is not finite and positive, a `loop` of `NaN`, a `keep` that is not positive,
`start: 'end'` on a run that never ends, and an opening time that is not finite (`NaN`, or `Infinity` on a run
that never ends). It throws an `Error` when `mix`
makes its mix on some other transport.

### `Clock`

`handle.clock` is the run itself. Reading it is cheap; every field is live.

| Member | Meaning |
|---|---|
| `elapsed` | ms the run has played, rate applied, counted across passes. A loop never wraps it: the pass number grows instead. |
| `pass` | Which pass `elapsed` falls in, 0 first; the last once the run is over. |
| `phase` | How far through its pass, 0 to 1. Once the run is over, where its last pass ends: 1, or the part of a pass a fractional `loop` leaves (0.5 for `loop: 2.5`). 0 with no duration. |
| `duration` | ms per pass, `Infinity` for a run that never ends. Writable; see below. |
| `origin` | The time `elapsed` 0 is shown as. |
| `speed`, `speeds` | As declared. |
| `seekable` | Whether `seek` and a negative `rate` are allowed. |
| `ended` | A finite run has played to its end. |
| `rate` | Signed. Writable: a write changes speed at once and replaces any ramp. |
| `loop` | Passes, as `ClockSpec.loop`. Writable; see below. |
| `ramping` | A ramp is moving `rate`. |
| `heading` | The ramp as of the last sync, `{ to, left }` with `left` in real ms, or `null`. |
| `ramp(to, over)` | Moves `rate` to `to` linearly over `over` real ms, the position continuous. `over` of 0 or less sets the rate at once; one that is not finite throws. |
| `seek(elapsed, line?)` | Moves to `elapsed`, clamped to the run, without running state forward to meet it. |
| `sync(timestamp)` | The frame loop reports the time, once a frame. |
| `rebase()` | The time between now and the next sync does not count. |
| `inert` | Another frame would change nothing: paused, no ramp, and nothing changed since the last sync. |
| `onWake(fn)` | Called when a change needs frames again, once until the next sync. Returns the unsubscribe. |
| `subscribe(fn)` | Called on a rate, ramp, seek, loop, or span change, when a ramp settles, and when the run ends; never per frame. Returns the unsubscribe. |

Rules that bite:

- **A run stops at its ends.** A sync that would carry the clock past the end of a finite run, or below 0 when
  playing backward, stops it there with `rate` 0 and tells subscribers. A ramp through rate 0 that turns the clock
  back before the end is followed. An endless run stops only at 0.
- **A pass line is two places.** A time exactly on the line between two passes reads as the start of the later
  pass. `seek(t, 'end')` makes it read as the end of the earlier one, `phase` 1, until the clock next moves.
- **`seek` throws** an `Error` on a clock that is not seekable, and a `RangeError` on `NaN` or, for a run that
  never ends, on `Infinity`. A seek to where the clock already stands notifies no one.
- **A `rate` or `ramp` target** that is not finite, or negative on a clock that is not seekable, throws a
  `RangeError`.
- **`sync`** throws a `RangeError` on a time that is not finite. The first sync after a `rebase`, or after the
  clock went inert, only records the time, and a time earlier than the last sync counts nothing.
- **Writing `duration`** (positive, `Infinity` allowed) keeps `pass` and `phase`, so the playhead holds its place
  in the content; an ended run stays ended. On a clock that is not seekable, or a run that was or becomes endless,
  it keeps `elapsed`, clamped.
- **Writing `loop`** keeps the pass and the ms within it, the pass clamped to the run's last; on a clock that is
  not seekable it keeps `elapsed`, clamped.

### `ClockHandle`

What `createClock` returns: the clock, and what its host does with it.

| Member | Meaning |
|---|---|
| `clock` | The `Clock`. |
| `mix` | The mix `ClockSpec.mix` made, or `null`. |
| `step` | `ClockSpec.step`. |
| `runTo(elapsed, { step?, speed?, line? })` | Plays the clock forward to `elapsed`, at most `step` ms a frame (default `ClockSpec.step`), as frames nothing shows, and leaves it paused there. How a clock that is not seekable reaches a time. `line` is `seek`'s: which side of a pass's line it stands on. |
| `reset()` | Back to where it opened, at the last declared rate. Allowed on a clock that is not seekable. |
| `declare(spec)` | Takes up a new declaration. See "Shown time". |
| `override(span)` | Lays `{ duration?, origin? }` over the declared ones, until called with `null`. |
| `onFrame(fn)` | `fn(elapsed, pass)` after each sync that moved the clock or followed a change. Returns the unsubscribe. |

### Recording where a clock stood

`clockPosition(clock, declared, declaredOrigin = 0, declaredLoop = false): ClockPosition` reads a clock into a
record that `createClock(spec, at)` reopens. `declared` is the duration the spec gave (`undefined` for endless);
a field equal to its declared value is left out.

| `ClockPosition` field | Meaning |
|---|---|
| `elapsed`, `rate` | Always present. |
| `duration` | Absent when the clock still ran at its declared duration. |
| `measured` | The duration `elapsed` was counted in, declared or not; `null` for a run that never ends. Absent from a record made before it was kept. |
| `origin` | Absent when the clock still showed its declared origin. |
| `loop` | Absent when the clock still made its declared passes. |
| `passEnd` | `true` when it stood at the end of a pass another follows, as `seek(…, 'end')` leaves it. |
| `ramp` | `{ to, left }` when a ramp was moving `rate`; a reopened run carries it on. |

## Shown time

The **shown time** is `origin` plus how far the clock stands into its pass: per pass, so a looping clock shows the
same span each time round. `elapsed` stays the position on the whole run.

| Function | What it does |
|---|---|
| `shownInPass(clock)` | `origin + (elapsed - pass * duration)`, or `origin + elapsed` for an endless run. Takes any object with `origin`, `elapsed`, `duration`, and `pass`. A time on a pass line shows as the end of the pass before only when the clock stands at that end (`phase` 1). |
| `seekInPass(clock, ms)` | The inverse: moves to shown time `ms` within the pass the clock stands in, clamped to that pass. A time at or past the pass's end stands at its end, not the next pass's start; `NaN` stands at the pass's start. A fractional last pass is the shorter rest of the run. |

### Changing the span under a running clock

`declare` and `override` change the span and keep what the viewer sees: the same pass, and the same shown time
within it, clamped to the new pass and run. Play state and rate are left alone, and subscribers hear it as a seek.

- **`declare(spec)`** takes up `spec`'s `duration`, `origin`, and `speed`, and its `rate` as the one `reset`
  opens at. It takes `loop` only when that differs from the last declaration's, so a loop the user toggled since
  survives an edit that only moves the span. It does not keep `phase`, as writing `duration` does. On a clock that
  is not seekable it keeps `elapsed`, clamped. It throws a `RangeError` on a run that never ends for a clock that
  opens at its `'end'`, and validates the declaration even under an override.
- **`override(span)`** replaces the declared `duration` and `origin` with whichever `span` gives, until
  `override(null)`. A `declare` under it changes what lies beneath, not the override.
- **A run that was or becomes endless** has no pass to keep: `elapsed` moves only by the change of `origin`, then
  is clamped.
- **Either call checks before it writes**, so a declaration or override it refuses is not kept.

### Holds

A **hold** pauses a clock at a time its span may not reach yet, and keeps placing it there as `declare`, an
`override`, or a `duration` or `loop` write moves the span. It sets the rate to 0 at once. Any other change, a rate,
a ramp, or someone else's seek, releases it. A clock that is not seekable is never held.

| Function | Holds at |
|---|---|
| `holdAt(handle, shown)` | A shown time within the first pass; `null` is the span's start. A time past the pass's end waits at the end until the span reaches it. |
| `holdPosition(handle, position)` | A recorded position across the whole run, so a clock of several passes comes back in the pass it stood in. `position` is a `HeldPosition`: `elapsed`, `passEnd`, `duration`, `measured`, and `origin` of a `ClockPosition`. |

Both return a `PlayheadHold`:

| Member | Meaning |
|---|---|
| `pending()` | The time the hold waits for while the clock stands elsewhere, else `null`: `holdAt`'s shown time as asked, unclamped, and `holdPosition`'s `elapsed` on the clock's current span, unclamped. `null` once released. |
| `release()` | Stop holding. Idempotent. |

For `holdPosition`, a position recorded under the same `duration` and `origin` holds at its `elapsed` exactly. One
recorded under another keeps its pass and the time it showed within it, clamped to the pass. Where either span is
endless it keeps the shown time across the run. The recorded duration is `duration`, else `measured`, else the
clock's own.

A hold cannot tell a foreign seek to exactly the held, clamped value from its own, so such a seek does not release
it.

## Readings

A `Reading` is a measurement that runs on between updates, such as a count shown between reports. It is plain
data, so it crosses a wire or a worker.

| Field | Meaning |
|---|---|
| `value` | As measured. |
| `at` | The host time it arrived (`performance.now()`). |
| `rate` | Value units per host ms: 1/1000 for a count of seconds, 0 for one paused or done. |
| `hold` | A value it shows until its own line passes it. Set by `nextReading`. |

| Function | What it does |
|---|---|
| `readingAt(r, now)` | `value + rate * (now - at)`, or the hold while that line is still behind it. |
| `holdEndOf(r)` | The host time the hold lets go, its line reaching the held value; `at` when nothing is held. |
| `nextReading(shown, next, options?)` | `next` as it should show after `shown`: on the new line, but holding the value `shown` reached when `next` lands behind it in the direction it moves, so a count never runs backward. An update standing still, or further behind than `maxHold` host ms (default 2000), snaps. |

## A registry of clocks

`createClockRegistry(shared: ClockHandle | null = null): ClockRegistry` holds a host's clocks: each run's, by id,
and optionally one **shared clock** that runs playing on a common clock all hold. It is built on a reflectable
store named `'clocks'` ([§2.3](../02-foundations/03-registries.md)), so an id shows its newest registration, and
releasing that one brings back the one it displaced.

| Member | Meaning |
|---|---|
| `register(id, handle, target?)` | Publishes `handle` under `id` and returns the release. `target` is a `ClockTarget`, `() => object | null`, resolving the element showing the clock; it is read when needed, so a ref filled later works. |
| `get(id)` | The id's clock, or `null`. |
| `shared` | The shared clock, or `null`. |
| `targets(handle)` | The targets showing `handle`, one per registration. Empty when any registration named none, since that one may be seen anywhere. |
| `all()` | Every clock once, the shared one included, however many ids hold it. |
| `subscribe(listener)` | Fires after any register or release. Shaped for `useSyncExternalStore`. |
| `reflection` | A `Reflection<ClockEntry>`: each id's `{ handle, target }`, with the registrations it shadows. |

`ClockTarget` is opaque to the registry, so the root entry needs no DOM; the loop below treats an `Element` as the
thing in view.

## `useClockLoop` { .react }

`useClockLoop(registry, options?): void` is the one frame loop for every clock in a registry. `options` takes
`requestFrame` and `cancelFrame`, for tests. It runs on `useVisibleRaf`, so it stops while the page is hidden, and
it is shaped like a blits `ticker`, so one could take its place.

- **One loop, sleeping when idle.** Each frame it syncs every clock that is not inert. Once every clock is inert it
  sleeps, until a clock's `onWake` asks for a frame.
- **A clock not seen is not advanced.** A clock is gated, skipped and rebased, only when all three hold: it is not
  the registry's shared clock, every registration of it named a target, and none of those targets intersects the
  viewport, as an `IntersectionObserver` reports. A target not yet resolved, not an `Element`, or not yet reported
  counts as seen. Where there is no `IntersectionObserver`, nothing is gated.
- **No jump on return.** A gated clock is rebased each frame it is skipped, so it resumes without one, and the loop
  wakes when a target comes back into view. While asleep with a playing clock skipped, it looks every 250 ms for a
  target swapped for one not yet observed or come to resolve to nothing.
- **No time owed from before.** A clock joining the loop, or uncovered when a registration that shadowed its id is
  released, is rebased. On resume from a hidden page every clock is rebased.
- **One clock's error spares the rest.** A `sync` that throws is rethrown once every other clock has synced, and
  the loop keeps running for them.

## What takes a clock

Each takes a `ClockHandle` and leaves the syncing to a host's `useClockLoop`.

| Taker | How |
|---|---|
| The animator | `UseAnimatorOptions.clock`: advances when the clock moves, and a move back plays running animations backward. [§8.2](02-the-animator.md). |
| A simulation | `UseSimulationOptions.clock`: steps once per `step` ms of the clock's time. Declare it `seekable: false`. [§8.8](08-simulation.md). |
| A lab | An instrument's `clock` capability is a `ClockSpec`; `useLabClocks` (`packages/labkit/src/clock/useLabClocks.ts`) makes the lab's registry with the lab's clock as the shared one, reopened from its record, and runs `useClockLoop`. Presenting a lab takes a `ClockRegistry` as well. [§13.2](../13-app-frames/02-labs.md). |
| A workshop story | A story declaring a timeline gets a clock of its own, in a registry of its own, where nothing above supplies one (`packages/forge/src/timeline/StoryClock.tsx`). [§13.3](../13-app-frames/03-the-component-workshop.md). |

## Read from

In `packages/clock`: `package.json`, `README.md`, and in `src/`: `index.ts`, `react.ts`, `types.ts`, `clock.ts`,
`run.ts`, `place.ts`, `hold.ts`, `reading.ts`, `speeds.ts`, `validate.ts`, `registry.ts`, and `useClockLoop.ts`.
Beside them: the `clock` option in `packages/animator/src/useAnimatorOptions.ts` and
`packages/simulation/src/types.ts`; `packages/labkit/src/clock/useLabClocks.ts`; the clock lines of
`packages/labkit/src/lab/presentation.tsx`; `OwnClock` in `packages/forge/src/timeline/StoryClock.tsx`; and the
declaration of `passesOf` in blits (2026-12-13).

Not yet covered here, and still to be read from the source: blits' `transport` itself (how it counts host time,
ramps, and history), and labkit's transport controls and trial clocks (`packages/labkit/src/clock/`), which belong
to [§13.2](../13-app-frames/02-labs.md).
