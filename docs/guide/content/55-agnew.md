# 55. agnew: a lab for making art

agnew makes spirograph-style line art in 3D. A curve is a stack of plain-data blocks, sources such as rotating arms,
pendulums, and torus windings, and modifiers that wrap, decay, or turn what came before, drawn with three.js as
glowing lines, lit tubes, ink, or ribbons. Its lab is not a bench for tuning something shipped elsewhere: it is
deployed as the project's site, and a finished piece is whatever its one trial holds. This chapter reads agnew at
1719fbb (2026-11-26), a repository of its own that installs weasel 2.0.0 from npm, for how a lab carries finished
work: one trial with no settings, a 3D picture the engine does not draw, pieces kept in links and files, and a loupe
over the art. Nothing here is quoted: modules and functions are named in prose, and each claim is from the source
unless it says the app's README.

[Outside it](reference/16-apps/02-outside-it.md#agnews-lab) lists the lab's manifest and every name it imports. The
repository is two npm workspaces: `agnew` (`packages/agnew`), the curve model and its `agnew/three` renderer, which
import nothing from weasel, and `@agnew/lab` (`apps/lab`), built only on the library's public API, which is what this
chapter reads. Its parts, and the chapters that taught what each is built on:

| Part | Where | Built on | Chapter |
|---|---|---|---|
| The lab | `App.tsx`, `present.ts` | `<Lab>` with one instrument, presenting on `?bare` or `?present` | [33](33-instruments-and-trials.md), [34](34-labs-pages-annotations-presenting.md) |
| The instrument | `instrument.tsx` | `defineInstrument` with `clock`, `undo`, `orbit: false`, and four sidebar contributions | [33](33-instruments-and-trials.md), [34](34-labs-pages-annotations-presenting.md) |
| Undo | `session.ts` | `undo.snapshotOn` naming an event of the app's own, sent through the render context's `emit` | [7](07-history-and-undo.md), [33](33-instruments-and-trials.md) |
| The panels | `panels/`, `viewSchema.ts`, `MotionFields.tsx` | `f` schemas drawn by `ControlPanel`, writing into trial state | [20](20-schemas-and-stores.md), [21](21-one-schema-every-surface.md) |
| The block stack | `StackEditor.tsx`, `schema.ts` | ui's `EffectList`, with a `ControlPanel` per card built from the library's `ParamSpec` | [30](30-the-ui-kit.md) |
| The picture | `Picture.tsx`, `flyKeys.ts` | `agnew/three`'s view, played on the trial clock, with `TrialTransport` and `usePresentation` | [34](34-labs-pages-annotations-presenting.md), [41](41-time-and-the-animator.md), [45](45-3d.md) |
| Links, presets, and files | `state.ts`, `saved.ts`, `files.ts`, `panels/PresetPanel.tsx` | Nothing of the engine's: the URL hash, `localStorage`, and a JSON file of the app's own | [11](11-saving-and-loading.md) |
| Export | `panels/ExportPanel.tsx` | The library's `exportPNG` and `record` | [40](40-export-and-rendering-off-screen.md) |
| The loupe | `ArtLoupe.tsx` | labkit 2.0.0's `TrialLoupe` over the WebGL canvas | [34](34-labs-pages-annotations-presenting.md) |
| Icons | `main.tsx`, `vite.config.ts` | `IconRegistryProvider` and the `weaselIcons` build plugin in `app` mode | [31](31-themes-icons-and-cursors.md) |

What it leaves out says as much. The lab has no scene, no `<SceneCanvas>`, no dispatcher, and no `kernel3d`; it
declares no `canvas` or `stage` capability, sets `orbit: false`, and passes no `storageKey`, so labkit keeps nothing
between visits. The trial is a frame for the sidebar, the clock, undo, and presenting; the picture is the library's.

## A lab as the finished product

**One trial, with nothing to manage.** `App` mounts `<Lab>` with the one instrument, `mode="dark"`,
`addTrial={false}`, and `zoom={false}`, and its `suppress` drops the title bar's `clone`, `close`, `reset`, and
`snapshot` ([Chapter 34](34-labs-pages-annotations-presenting.md#chrome)). Its comment gives the reason: with one
trial, the actions for managing many have nothing to act on, and the URL hash, not labkit, holds a state worth going
back to. With no `storageKey`, nothing labkit owns survives a reload: no trial record, no layout, and no undo
history ([Chapter 33](33-instruments-and-trials.md#persistence)).

**The site and the embed are one page.** `present` is `startsPresenting(location.search)`, true when the query holds
`bare` or `present`. `?present` is labkit's own; `?bare` is the app's, the parameter its README says embeds link to.
The Preset section's Present button calls `usePresentation().enter`, and Escape leaves. Presented, `Picture` drops its
overlay, play controls, and loupe, and keeps its canvas: presenting is CSS over one tree, so nothing remounts and the
WebGL context survives the switch ([Chapter 34](34-labs-pages-annotations-presenting.md#presenting)).
`transport={false}` keeps labkit's own play controls off a presented trial, so an embed plays its loop with nothing
over it. [Chapter 51](51-composer-and-player.md) split a player from its composer so the player ships small; agnew's
embed is the whole lab, presenting. What stands apart from the lab is the library: `createAgnewView(canvas, …)`
shows a design with no weasel at all.

**Settings without a config.** The instrument declares `defaultConfig: () => ({})` and no `config`, so the trial
draws no settings panel and offers no Copy settings. Every value is trial state, a `LabState` of
`{ preset, design, view }`. The sidebar holds four `chrome` contributions in the `sidebar` region, and each draws
`ControlPanel`s over schemas made with `f` and `resolveConfigSchema`:

| Section | What it edits | Its schemas |
|---|---|---|
| Preset | Which preset the state came from; Save preset, Save file, Load file, Fit view, Replay, Copy link, and Present | One enum leaf over the built-in and saved presets, rebuilt as that list changes |
| Look | `view`: style, palette, background, bloom, line width and opacity, the camera's angle, a framing shape, the three layers, and GPU lines | `viewSchema`, with `showIf` on the style and the shape |
| Curve | `design`: turns, loop, pen passes, samples, the morph, and the block stack | `curveSchema`, the morph's weight, one per block kind, and one per motion |
| Export | Nothing in state: PNGs at 1×, 2×, and 4×, and a WebM of a chosen length | None: buttons and a number field |

Each panel is handed its `config`, `setConfig`, and `auto` by the app: `config` reads out of the state, `setConfig`
writes back through `withConfigValueAt` or a spread, and `auto` is the set of keys the state holds as auto. That is
`ControlPanel` used on its own, the lab row of [Chapter 21](21-one-schema-every-surface.md)'s table, with the app
rather than the trial owning the values. A config schema is fixed when the instrument is declared, and agnew's
controls are not: a design holds any number of blocks of any kind, so each block's card builds its schema from its
kind. Holding everything in state is what lets the controls follow the stack.

**Two kinds of auto.** The library has an `AUTO` of its own, the string `'auto'`, for a value worked out when the
design is evaluated: a block param whose spec allows it, a design's `samples`, and the view's line width, line
opacity, bloom, azimuth, and elevation. labkit's auto ([Chapter 33](33-instruments-and-trials.md#config)) is another
value, so the panels translate at the boundary: a write that `isAuto` recognizes stores the library's `AUTO`, and the
keys holding it go into the panel's `auto`. An auto row needs a number under it, since an edit pins it at that number.
The Look panel supplies the number in use, from the view's `resolved()`, which stands in for Chapter 33's `reportAuto`
in a trial with no config to report into; the block cards supply the spec's default.

**One write, several fields.** Picking a framing shape other than Free also sets its ratio, switches the fit to
tight, turns auto-rotate off, and puts the camera angle on auto; picking a style applies its `STYLE_DEFAULTS`.
`showIf` can hide a row but not write one, so these rules live in the Look panel's `setView`, and each lands as one
`setState`.

**Undo on an event of the app's own.** labkit records an undo entry when an event in `snapshotOn` fires, holding the
trial as it stood before the change ([Chapter 33](33-instruments-and-trials.md#undo)). Every write agnew makes is a
`setState`, which the default `state.change` records one by one, so a slider's drag would be a step per move. The
instrument sets `undo: { snapshotOn: [EDIT], maxDepth: 100 }` instead, with `EDIT` the app's `'agnew.edit'`. Its
`render(ctx)` hands `ctx.emit` to `bindEdits`, and `useAgnew()`, the hook every panel and the picture write through,
emits `EDIT` ahead of a write only when the trial's last write is more than 500 ms old. That entry holds the state
from before the burst, and the writes that follow within half a second of each other add none. The rule is time
alone, coarser than labkit's coalescing by path or [Chapter 7](07-history-and-undo.md#one-step-for-a-burst)'s time
window, which merges only writes with the same keys: two controls worked in quick succession are one step. In return
it needs nothing from the panels, none of which knows where a gesture starts or ends. The app's README says the
history covers the design and the look, not playback, and lasts until the page reloads.

## 3D line art in a trial

**The engine does not draw it.** A design evaluates to one polyline of `samples` points, at most `MAX_SAMPLES`
(150,000), which `agnew/three` draws in one of its four styles. The app's README says neon and ink lines are
evaluated on the GPU, from a GLSL copy of every block kind, so a moving curve only updates uniforms, while tubes and
ribbons rebuild on the CPU. There is no node to pick, select, or move; every interaction with the picture is the
camera's. [Chapter 45](45-3d.md)'s kernel puts 3D poses on scene nodes so the dispatcher's picking, inserting, and
snapping work in depth, and agnew has none of that work to give it. The README says `createAgnewView(canvas)` owns
the renderer, the camera, and the orbit controls, and the design doc says the library never depends on labkit.

**One view, made once.** `Picture` calls `createAgnewView(canvas, …)` once on mount, with the design, the view
settings, and two callbacks, and disposes it on unmount. Effects carry each change across: a new `design` goes to
`setDesign`, a new `view` to `setSettings`, and a new fit mode calls `fit()`. The sidebar sections reach the same
view through `useAgnewView()`, a ref kept per trial id, for Fit view, Replay, the camera buttons, and export.

**The trial's clock plays it.** The instrument declares `clock: { loop: true, rate: 1 }`
([Chapter 41](41-time-and-the-animator.md#a-clock)). `Picture` sets the clock's `duration` to the design's `loop` in
milliseconds and hands the clock to the view as `view.clock`. The library's `ViewClock` asks for `elapsed`, `rate`,
and `seek`, and its comment says a labkit trial clock fits as it is. Each frame the view reads its time from
`elapsed`, wrapped into the loop, and plays while `rate` is not 0, so the pen, every motion, and auto-rotation stop
together when the clock is paused. Outside a presentation the overlay holds a `<TrialTransport keys>`: play and pause,
speed, loop, and a scrub bar, on Space, the arrows, and the transport's other keys.

**Motion is the library's, on blits.** Any number param can move over the loop, as a wave or as eased keys, and a
design can morph toward a second stack with a weight that moves too. The Curve section draws these as
`MotionFields` under each block's card and as `MorphEditor` above the stack. The app's README says the library's
`animate` runs one blits mix with a looping voice per motion, the kernel Chapter 41 found under weasel's animator,
here used directly; and that every motion runs whole cycles per loop, so a recording of one loop repeats seamlessly.

**A camera of its own.** The instrument declares `orbit: false`, which says it draws 3D with its own camera and
silences the warning a 3D view in a trial with no orbit raises ([Chapter 45](45-3d.md#in-a-lab)). `agnew/three` runs
three.js's `OrbitControls`, and its angle is part of the view settings, `azimuth` and `elevation`, each a number or
auto. A drag that starts turns auto-rotate off when it is set to Orbit, and one that ends writes the angle into
state, so the angle travels with the piece in a link or a file; labkit's orbit would keep its camera in the trial's
view, which this lab does not store. The Look section's camera buttons, from `cameraPresetsFor(frameAspect(view))`,
set an angle the same way.

**Keys that are not bindings.** `useFlyKeys` flies the camera while W, A, S, D, R, or F is held, through
listeners on the window and a frame loop that runs while a key is down. It skips a key held with Mod, Ctrl, or Alt,
or typed into a field, and listens in the capture phase so the transport's R reads as taken rather than reversing
the clock. [Chapter 15](15-keys-scopes-and-keymaps.md) made keys bindings on a canvas's input scope; this lab has no
dispatcher, so its keys are listeners.

**The block stack is a ui list.** `StackEditor` draws the stack as ui's `EffectList` ([Lists, trees, grids,
and the layer list](reference/11-app-chrome/01-the-ui-kit.md#lists-trees-grids-and-the-layer-list)): a card per
block, numbered by its place and colored by its kind, with a switch for `enabled`, reordered by dragging its number.
An open card's body is a `ControlPanel` and the block's motions. Blocks have no names, so a card shows its kind's
label, and since the list's `onChange` reads back only order, the switch, and removal, a typed rename snaps back.

**Params as plain data.** A block kind describes its params as `ParamSpec` values, a number with a range, step,
suffix, and whether it may be auto, a boolean, or a choice, so the library carries no UI. `paramSchema(specs)` maps
each to an `f` leaf, and `cachedParamSchema` keeps one resolved schema per kind. Since 2.1.0 the engine has this
piece: `ParamShape` in `@weasel-js/prefs-schema`, which a runtime library can import without labkit, compiled to a
config by labkit's `f.params` ([Params](reference/12-settings/01-schemas.md#params)). agnew's TODO files the move
and closes it when the hand-written converter is gone.

## Saving and reopening pieces

A piece is a `LabState`, and `snapshot(state)` is its saved form: the preset's name, the design with its block ids
taken out (`portableDesign`, since ids are local and remade on load), and the view settings. The lab keeps that form
in three places, none of them the engine's:

```mermaid
flowchart LR
  panels["Panels and the picture<br/>setState through useAgnew"] --> state["Trial state<br/>LabState"]
  state -- "250 ms after a change" --> hash["URL hash"]
  hash -- "initialState, as the trial opens" --> state
  state -- "Save preset" --> saved["localStorage<br/>agnew.presets"]
  saved -- "picked from Preset" --> state
  state -- "Save file" --> file[".agnew.json"]
  file -- "Load file" --> state
  state --> view["agnew/three view"]
  view -- "Export" --> out["PNG and WebM"]
```

| Where | Holds | Written | Read |
|---|---|---|---|
| The URL hash | The snapshot as JSON in URL-safe base64, the library's `encode`, after `#s=` | By `writeHash`, through `history.replaceState`, 250 ms after the last change to state | Once, by `initialState`, as labkit creates the trial |
| Saved presets | A list of `{ name, state }` under the `localStorage` key `agnew.presets`, sorted by name | Save preset; a name already there is replaced | As the Preset section mounts; each joins the dropdown as "name (saved)", and the morph's list of targets |
| A file | `{ agnew: 1, name }` and the snapshot, named `agnew-<name>.agnew.json` | Save file | Load file |

**Every state is a link.** The hash follows the state, undo included, since an undo is a state change like any
other, and Copy link copies `location.href`. The write goes through `history.replaceState`, outside labkit, so it
adds no browser history and no undo step. A link opened with `?bare` presents that piece, since the presented trial
is created from `initialState` like any other.

**Reading what someone else wrote.** All three read through `restore(raw, dropped)`, which builds a state from
untrusted JSON and lists, one phrase each, what it left out. The design goes to the library's `sanitizeDesign`: a
version 1 or 2 design loads, a version 1 design as one with no motion, and any other version is refused; a block of
an unknown kind, a param of the wrong type, and a motion on a param that cannot move are dropped; blocks past
`MAX_BLOCKS` (64) are cut, and the design's turns, samples, loop, and passes are clamped to their ranges. The view
goes to the lab's `sanitizeView`, which keeps a field only if it has the default's type, or, for the five that may be
auto, is auto or a finite number, and checks each enum against the library's list. What was dropped becomes one
sentence in the Preset section: "Left out of this link, which this agnew can't read: …". A link with no usable design
opens on the first preset and says so; a file that is not JSON, holds no design, or comes from an unknown version is
refused with a sentence naming why. Where [Chapter 11](11-saving-and-loading.md#versions)'s scene migrates old
snapshots and runs node upgrades, agnew has one version number, on the design, and repairs by dropping what it cannot
read and saying so. A saved piece holds no undo history.

**What the engine has since.** labkit 2.1.0's `@weasel-js/labkit/link` carries `packLink`, `unpackLink`, and
`useHashLink`, a lab's state as a shareable URL hash ([Labs](reference/13-app-frames/02-labs.md)). agnew's TODO files
the move, with its design versions mapped onto the links' `migrate`, and closes it when the lab's `state.ts` and the
library's `encode` and `decode` are gone.

## A loupe for detail

The Look schema's default line width is 1.6 px, under bloom, so how a line looks is decided a pixel at a time.
While the lab is not presenting, `Picture` mounts `ArtLoupe` beside its overlay, and `ArtLoupe` mounts labkit
2.0.0's `<TrialLoupe>` with two things: `source`, a function returning the WebGL canvas, and `hostRef`, the same
canvas as the element the lens tracks. Given no `enabled`, a `TrialLoupe` follows the Loupe toggle the trial's
toolbar offers while such a lens is mounted, and holding to peek shows it either way.

A WebGL canvas made without `preserveDrawingBuffer` is cleared once the browser composites it, so a lens reading one
has to capture each frame as it is drawn ([Canvas sources](reference/11-app-chrome/08-the-loupe.md#canvas-sources)).
`agnew/three` creates its renderer with `preserveDrawingBuffer: true`, so the last frame stays readable, and
`ArtLoupe`'s comment says the lens reads the canvas directly, with no capture after each draw. The choice is the
library's, made for every page that mounts the view; the lab only points the lens at its canvas. Presenting removes
the lens with the rest of the overlay, so an embed never shows it.

`TrialLoupe` is not in the labkit this book teaches: it was deleted on 2026-11-30, after 2.0.0. In 2.1.0 every
`<Lab>` mounts the full loupe, and a trial declares a canvas labkit did not create with `<LensRegion source>`, which
is also what the eyedropper samples ([Chapter 34](34-labs-pages-annotations-presenting.md#the-loupe-and-eyedropper)).
agnew's lockfile resolves labkit 2.0.0, which has `TrialLoupe`; its manifest's `^2.0.0` would let a fresh install
take 2.1.0, where `ArtLoupe`'s import fails.
