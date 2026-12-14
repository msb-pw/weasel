---
packages: [labkit, ui]
---

# 16.2 Outside it

Five projects outside this repository are built on weasel, each in a repository of its own that installs the
`@weasel-js/*` packages from npm. They cover the shapes an app takes beyond the editor frame: a lab tuning an
algorithm over several pages (segmento), a lab whose output is the product (agnew), an editor for another program's
file format in physical units (lbx-editor), a player that ships none of weasel at runtime (tracey), and a live
dashboard with a scene but no document (skulkr's dashboard). For each, this page says which packages its manifest
names, what it takes from the engine and what it leaves out, which version it pins, and which pages of this reference
cover what it uses. The source is read from each project's own checkout; nothing here was run.

Most of what they take comes through two packages: labs from `@weasel-js/labkit`, and components from
`@weasel-js/ui`. The import paths these projects use:

| Import | Used for | React |
|---|---|---|
| `@weasel-js/labkit` | `Lab`, `LabShell`, `defineInstrument`, the config builder `f`, `ControlPanel`, `useTrialHistory`, `usePersistedState`, `TrialTransport` | Required peers `react` and `react-dom` (`^19.0.0`); labkit also imports `@weasel-js/core`'s root, which needs React too. |
| `@weasel-js/labkit/loupe` | `labLoupe`, the lens overlay as a lab contribution | As the root. |
| `@weasel-js/labkit/styles.css` | The lab shell's stylesheet, imported once in the entry | None. |
| `@weasel-js/ui` | The component barrel: `Icon`, `Select`, `EffectList`, `ResizeHandle` | Peers `react` and `react-dom` (`>=18`). |
| `@weasel-js/ui/components/*` | One component per subpath (`Segmented`, `Properties`, `Tooltip`, `LiveQuantity`, …), so a bundle loads only those | As the root. |
| `@weasel-js/ui/style.css` | The components' stylesheet, which the published package ships as a file | None. |

labkit's peers `@weasel-js/core`, `@weasel-js/text-tools`, and `@weasel-js/theme` name an exact version (`2.1.0` in
this repository), and so does ui's peer `@weasel-js/animator`; `vite` is labkit's one optional peer, for
`@weasel-js/labkit/vite`. Why weasel packages are peers is [§1.2](../01-orientation/02-packages.md#peers).

Neighbors: the apps in this repository are [§16.1](01-in-this-repository.md), and the shapes an app can take
[§16.3](03-shapes-of-app.md). Labs in full are [§13.2](../13-app-frames/02-labs.md), the UI kit is
Part 11 from [§11.1](../11-app-chrome/01-the-ui-kit.md), and numbers with units are
[§2.5](../02-foundations/05-numbers-with-units.md).

## The five at a glance

| Project | Shape | Frame | weasel at runtime | Pin |
|---|---|---|---|---|
| segmento | A lab tuning an algorithm, over two pages | `<Lab pages>` | labkit, ui, font, paint, geom; no scene | `2.0.0` exact (the lab), `^2.0.0` (the library) |
| agnew | A lab whose output is the product, deployed as the site | `<Lab>`, one instrument, one trial | labkit and ui only; three.js draws | `^2.0.0` |
| lbx-editor | An editor for P-touch `.lbx` label files, in points | `<LabShell>` around a `SceneCanvas` | core, editing, ui, ui-canvas, text-tools, labkit | `2.0.0` exact |
| tracey | A player for baked outline animations, and a lab to tune them | `<Lab>` (the lab only) | None: weasel is a build-time and lab dependency | `2.0.0` exact, all `devDependencies` |
| skulkr's dashboard | Live data in the UI kit, with a scene built from it and no document | Its own shell under `WeaselProvider` | core, editing's `pick`, hud, ui, scale, quantity, and more | `2.0.0` exact |

Every pin is behind this repository, whose packages are at `2.1.0`. Since every weasel package releases at one
version ([§1.5](../01-orientation/05-versions-and-releases.md)) and labkit's and ui's weasel peers are exact, an app
names every `@weasel-js/*` package it installs at one version.

**Running against a checkout.** segmento and skulkr's dashboard declare weasel in an `.alpo.json` (`"repo":
"~/src/weasel"`, `"via": "vite"`, packages `@weasel-js/*`) and mount alpo's Vite plugin, which serves a local weasel
checkout's built `dist` over the published packages while a link is active. Both Vite configs set `resolve.dedupe` for
`react` and `react-dom`, since a linked checkout would otherwise load its own React; skulkr adds `react-aria`,
`react-aria-components`, and `react-stately`, because a trigger from one React Aria copy and a popover from another
share no state. The link record (`.alpo.local.json`) is gitignored. lbx-editor and agnew install from npm only.

## segmento's lab { .react }

segmento designs a segment display that can show a given set of glyphs from a font. The repository is an npm
workspace of two packages: `segmento` (`packages/segmento`), the algorithm with no DOM, and `@segmento/lab`
(`apps/lab`), a labkit lab for tuning it.

| Manifest | weasel and blits dependencies, as written |
|---|---|
| `packages/segmento/package.json` | `"@weasel-js/geom": "^2.0.0"` |
| `apps/lab/package.json` | `"@msb235/blits": "^1.1.0"`, and `"2.0.0"` for each of `@weasel-js/core`, `font`, `geom`, `icons`, `labkit`, `paint`, `ui`, `ui-canvas`, and `ui-logic` |

The lab's source imports no `@weasel-js/ui-logic`, nor `@weasel-js/geom` directly; geom reaches it through the
library.

**The library** uses geom alone: `pathFromD` to read glyph outlines, `@weasel-js/geom/booleans`
(`pathToMultiPolygon`, `multiPolygonToPath`, and `pathFaceArrangement`, which cuts the cell into faces), and
`@weasel-js/geom/warp`'s pin warp to bend a glyph. `bend.ts` reads `pinWarpMap` and `pinWarpSolve`, falling back to
`puppetMap` and `puppetSolve`; the rename it guards against (2026-11-14) is already in 2.0.0. `geom/booleans` needs
`polygon-clipping` and the pin warp needs `earcut`, both optional peers of geom; the library's manifest names
`polygon-clipping` and `clipper-lib`, not `earcut`.

**The lab** is two pages, each its own HTML entry (`index.html`, `snap.html`) and its own stored trial:

| File | What it sets up |
|---|---|
| `apps/lab/src/pages.ts` | `PAGES`, `{ value, label, href }` for Segmento (`'./'`) and Snap (`'snap'`), and `LAB_PAGES`, the same as `LabPage`s (`{ href, label }`). Both pages pass it as `<Lab pages>`, so each page's title switches to the other. |
| `apps/lab/src/main.tsx` | `<Lab instruments={[segmento]} title="segmento" mode="dark" addTrial={false} zoom={false} menuBar={false} storageKey="segmento" renderers={{ family: familyControl }} labChrome={[labLoupe]} pages={LAB_PAGES}>` inside an `IconRegistryProvider` holding `kitIcons` and segmento's own table. |
| `apps/lab/src/config.ts` | The settings, declared with labkit's `f` and typed by `ConfigOf`. |
| `apps/lab/src/useLabHistory.ts` | The lab's own undo history, handed to the trial with `useTrialHistory`. |

The instrument is `defineInstrument<LabState, Config>` with `config`, `initialState` (`{ edits: [], locked: '',
strokes: [], pins: [] }`), `render` (the `Workspace`), two sidebar sections marked `start: true` (Readout and
Preview), and `undo: { snapshotOn: [] }`, so the trial takes no snapshots of its own. Instead `useLabHistory` keeps one
stack over settings, edits, locks, strokes, and pins and hands it over as a `TrialHistorySource`; its `record` does
nothing, because the history already records a settings change by diffing the render it causes. The `family` setting
draws its own control through a `LeafRenderer`. Panel state that survives a reload (the glyph sort, shading,
the glyph column's width, the open edit, Preview's text, saved glyph sets) uses `usePersistedState`, and so do the
undo stacks (`'history'`).

In 2.1.0, `<Lab loupe>` defaults to the lens overlay, and `labLoupe` is documented as that overlay for a lab that
passes `loupe={false}` and mounts it through `labChrome`; segmento's 2.0.0 lab passes `labLoupe` without
`loupe={false}`.

| Takes | Leaves out |
|---|---|
| labkit's `Lab`, pages, config builder, persisted state, and trial history | The scene graph: the big cell and the edit views are SVG, and the glyph grid's and Preview's small cells are 2D canvases the lab paints itself |
| ui's `Icon`, `Select`, `EffectList` (the edits list), `ResizeHandle`, and `SegmentedBar` (`ui/components/Segmented`) | The dispatcher, tools, and actions: the views handle their own pointer events |
| font's outline registry: `loadFontOutlines`, `glyphOutline`, `listFontOutlines`, `registerFontOutlines`, `outlineFace`, `canQueryLocalFonts`, `enableLocalFontOutlines` | Text layout: glyphs are read as outlines only |
| paint's `cssColorLiteral`; core's `toIconRef` and the `IconTable` type | Everything else in core |

To build something like it, read [§13.2](../13-app-frames/02-labs.md) (pages, undo, persistence, chrome, the
loupe), [§2.1](../02-foundations/01-geometry.md), [§6.7](../06-editing/07-booleans.md),
[§6.9](../06-editing/09-path-effects-and-warps.md), and [§7.3](../07-text/03-fonts.md).

## agnew's lab { .react }

agnew draws spirograph-style line art in 3D. Its library, `agnew` (`packages/agnew`), is a curve model with no DOM and
an `agnew/three` renderer; it depends on `"@msb235/blits": "0.8.1"`, takes `three` as a peer, and uses no weasel. The
lab, `@agnew/lab` (`apps/lab`), is the product: it is deployed as the project's site, and `?bare` (or labkit's own
`?present`) opens it presenting, the picture alone, for embedding.

| Manifest | weasel dependencies, as written |
|---|---|
| `apps/lab/package.json` | `"^2.0.0"` for each of `@weasel-js/core`, `icons`, `labkit`, `theme`, and `ui`; `"@weasel-js/icons-plugin": "^2.0.0"` in `devDependencies` |

The lab's source imports only `@weasel-js/labkit` (and `/loupe`, `/styles.css`), `@weasel-js/ui`, and
`@weasel-js/icons/react`. `vite.config.ts` mounts `weaselIcons.vite({ mode: 'app' })`, and `main.tsx` hands the
`virtual:weasel-icons` table to `IconRegistryProvider`, so the build ships only the glyphs used.

| File | What it sets up |
|---|---|
| `apps/lab/src/App.tsx` | `<Lab instruments={[agnewInstrument]} title=… mode="dark" present={startsPresenting(location.search)} transport={false} addTrial={false} zoom={false} suppress={['clone', 'close', 'reset', 'snapshot']}>`. No `storageKey`, so labkit persists nothing; the state lives in the URL hash. |
| `apps/lab/src/instrument.tsx` | `defineInstrument<AgnewState, Record<string, never>>`: `defaultConfig: () => ({})` and no `config`, so the trial has no settings panel; `undo: { snapshotOn: [EDIT], maxDepth: 100 }`; `clock: { loop: true, rate: 1 }`; `orbit: false`; four sidebar sections (Preset, Look, Curve, Export). |
| `apps/lab/src/session.ts` | Emits `EDIT` (`'agnew.edit'`) through the render context's `emit` only when the trial's last edit is more than `GESTURE_GAP_MS` (500 ms) old, so a slider's drag is one undo step. |
| `apps/lab/src/Picture.tsx` | The three.js view, driven by `useTrialClock`, with `TrialTransport` and `usePresentation`. |

**Settings without a config.** The instrument declares no `config`; each sidebar section builds its own form with
`resolveConfigSchema` over an `f` schema and draws it with `ControlPanel`, writing into trial state rather than trial
config. `orbit: false` says the instrument draws 3D with a camera of its own, which silences the warning a 3D view in
a trial with no orbit raises. `suppress` throws on an id that is not there; the four agnew drops are built-in trial
actions. The block stack is ui's `EffectList`.

**Will not build on 2.1.0.** `ArtLoupe.tsx` imports `TrialLoupe` from `@weasel-js/labkit/loupe`, which was deleted
on 2026-11-30, after 2.0.0. In 2.1.0 a trial declares what the lab's lens shows with `LensRegion`, and a host outside
a lab mounts `LiteLoupe` (`@weasel-js/labkit/loupe/lite`). The caret ranges let a fresh install take 2.1.0.

| Takes | Leaves out |
|---|---|
| `Lab` presenting, the trial clock and transport, undo over custom events, `ControlPanel` as a standalone form | Rendering: three.js draws every style, on the CPU or on the GPU |
| `EffectList` from ui; the icon registry and the icon build plugin | The scene graph, kernel3d, and the dispatcher |
| | labkit persistence and trial management |

To build something like it, read [§13.2](../13-app-frames/02-labs.md) ("Presenting", "Undo", "Config and the
control panel", "Capabilities"), [§11.4](../11-app-chrome/04-icons.md), and [§8.1](../08-motion/01-clocks.md).

## lbx-editor { .react }

A visual editor for Brother P-touch label files (`.lbx`): open, edit, save, and print over WebUSB or Web Serial.
weasel gives it the scene, the canvas, the tools, and the chrome; `bil-lbx` reads and writes the file format, and
`obwat` drives the printer.

| Manifest | weasel dependencies, as written |
|---|---|
| `package.json` | `"2.0.0"` for each of `@weasel-js/animator`, `core`, `editing`, `font`, `icons`, `labkit`, `prefs`, `text-tools`, `theme`, `ui`, and `ui-canvas` |

It consumes weasel from npm and lags: its pin is `2.0.0`, this repository's `packages/core/package.json` is `2.1.0`.
Its source imports no `@weasel-js/animator` or `@weasel-js/font`; they are listed as the exact peers ui and core
require.

**Units.** World units are points, 72 to the inch. The tape is the page, drawn landscape: its width on the canvas is the
label length in points, its height the tape width in points. Print is `renderSceneToPixels` with `printDrawOne`, which
calls the screen's `drawLabelNode` with the stored colors and black-on-white barcodes, `scale` `dpi / 72` on both axes,
and `sourceRect` the printable band, centered in the tape (`src/labelRender.ts`, `src/printRender.ts`). The property fields show points at one decimal and the status bar the pointer in millimeters,
both converted by the app; it uses no `@weasel-js/quantity`.

| File | What it sets up |
|---|---|
| `src/main.tsx` | Imports `@weasel-js/theme/tokens.css`, `@weasel-js/theme/fonts.css`, `@weasel-js/ui/style.css`, and `@weasel-js/labkit/styles.css`, tokens first; mounts `IconRegistryProvider` with `kitIcons` whole and the app's own table. |
| `src/App.tsx` | `useScene` with one system layer (`'objects'`), `useSelection({ mode: 'multiple' })`, and `DepRegistryProvider`, `ActionsProvider`, and `SelectionContextProvider` around `<LabShell title="Label Editor" mode="auto">`, whose header is the app's own toolbar. The `SceneCanvas` takes `features={[view, pick, move, resize, edit, arrange]}` from `@weasel-js/editing/presets`, a `tools` patch, `insertNodeFactories`, `onToolsCreated`, `selectTool={{ rotate: false, resize: { behaviors } }}`, `viewport={{ recenter }}`, a controlled `view`, and `layers`. |
| `src/useCanvasLayers.ts` | `layers`: a `paper` layer drawn `before: 'scene'` (the tape), and `scene: { drawOne, postProcess }`, which dims content outside the label. |
| `src/labelRender.ts` | The unit math onto `renderSceneToPixels`. |

`pick` mounts the select tool; every other palette tool comes from a public factory and the `tools` patch, whose key
order sets the palette's order. It leaves out `rotate` (labels do not rotate) and `ingest`, whose drop handling would
compete with the app's own `onDrop`. Its `tools` patch also sets `lasso: false`, dropping the lasso `pick` mounts since
2.0. The chrome is ui, imported by subpath: `ToolPalette`, `PrefsDialog`,
`ToastRegion`, `PropertyList` and `PropertyField` (`ui/components/Properties`), `Sidebar`, `ZoomControl`,
`ActionBar` (its `reorder` group for z-order), `Callout`, and `LayerList` fed by ui-canvas's `useSceneLayerList`.

| Takes | Leaves out |
|---|---|
| A scene, presets, tools from public factories, insert factories, a custom `drawOne`, headless raster | `EditorShell`: the frame is `LabShell` and the app's own panels |
| MSDF text through `textCommand` | `@weasel-js/quantity`; units are the app's arithmetic |
| ui components by subpath, `PrefsDialog` | The icon build plugin; it registers all of `kitIcons` |
| | `rotate` and `ingest` presets |

To build something like it, read [§5.14](../05-input/14-presets.md), [§5.12](../05-input/12-tools.md),
[§4.6](../04-drawing/06-painters.md), [§4.10](../04-drawing/10-rendering-off-screen.md),
[§2.5](../02-foundations/05-numbers-with-units.md) (for units weasel can carry instead),
[§11.1](../11-app-chrome/01-the-ui-kit.md), and [§13.1](../13-app-frames/01-the-editor-frame.md) for the frame it
does without.

## tracey

tracey bakes any SVG's paths, schedules pens along them by distance, and plays the result: with a runtime that
depends on nothing, as a blits patch, or compiled to an SVG that animates by CSS alone. weasel measures the paths at
build time, and nothing that plays them needs it.

| Manifest | weasel and blits entries, as written |
|---|---|
| `package.json` `devDependencies` | `"2.0.0"` for each of `@weasel-js/core`, `geom`, `icons`, `labkit`, `svg`, `theme`, `ui`, and `ui-canvas`; `"@msb235/blits": "^1.5.2"` |
| `package.json` `peerDependencies` | `"@msb235/blits": "^1.4.0"`, optional |

| Import | Source | Needs |
|---|---|---|
| `tracey` | `src/runtime/` | Nothing |
| `tracey/compile` | `src/compile/` | Nothing |
| `tracey/blits` | `src/blits/` | `@msb235/blits` |
| `tracey/bake` | `src/bake/` | `@weasel-js/geom`, `@weasel-js/svg`, and a `DOMParser` |

**The bake** (`src/bake/bake.ts`) reads the SVG with `parseSvg` from `@weasel-js/svg`, and measures each path with
geom: `pathFromD`, `pathLengthTable`, `lengthAtCurve`, `pointAtLength`, `boundsOfPath`, `rotatePathAbout`, and
`pathToD`. It writes each edge's end points, control points, and exact arc length, and for a curve points at equal
steps of arc length; the runtime reads that JSON (`src/runtime/outline.ts`). The CLI, `scripts/tracey.ts`, runs the
bake under jsdom for `tracey bake` and `tracey css`. `@weasel-js/svg` 2.0.0 takes core, export, and text-tools as
peers (2.1.0 adds animator), so the bake's install carries them, at build time only.

**The lab** (`src/lab/`) is `<Lab instruments={[outline]} title="tracey" mode="dark" storageKey="tracey">` with
`kitIcons`. Its one instrument, `Outline`, uses labkit's own canvas rather than a scene: `canvas.layers` are an
`outline` layer marked `timed` (redrawn every frame the clock moves) and a `route` layer, and `canvas.initialView`
frames the specimen from the viewport's size. `clock` is a function of the config (`duration`, looping). `render`
returns the route's drag handles, positioned with `as2DView(trial.view)`. Chrome: a Route sidebar section, and
`TrialTransport` and an Export SVG button in the status region. `undo: {}` keeps the default snapshots.

| Takes | Leaves out |
|---|---|
| geom's arc-length tables and svg's parser, at build time | All of weasel at runtime |
| labkit's canvas layers, trial clock, and transport, for tuning | The scene graph and `SceneCanvas`, even in the lab |

To build something like it, read [§9.3](../09-data-in-and-out/03-svg.md), [§2.1](../02-foundations/01-geometry.md),
[§13.2](../13-app-frames/02-labs.md) ("Capabilities"), [§8.1](../08-motion/01-clocks.md), and the composer and player
split in [§1.2](../01-orientation/02-packages.md#composer-and-player).

## skulkr's dashboard { .react }

A live page of a project's audit rounds: a treemap of areas, the running rounds' lanes, charts, the jobs coming
back, and an area's defects. It is its own package in `dashboard/` (`skulkr-dashboard`, not a workspace). Its data
comes from the skulkr CLI, which a Vite plugin (`server/plugin.ts`) runs per request, and a server-sent event stream
announces each change. Nothing is saved or edited: the scene on its map is a view of that data.

| Manifest | weasel and blits dependencies, as written |
|---|---|
| `dashboard/package.json` | `"@msb235/blits": "^1.11.0"`, and `"2.0.0"` for each of `@weasel-js/animator`, `clock`, `core`, `editing`, `font`, `geom`, `gestures`, `hud`, `icons`, `loupe`, `paint`, `prefs`, `quantity`, `react`, `registry`, `routing`, `scale`, `select`, `storage`, `svg`, `theme`, and `ui` |

Its source imports no `@weasel-js/font`, `loupe`, or `paint` directly.

| File | What it sets up |
|---|---|
| `src/main.tsx` | Imports `@weasel-js/theme/tokens.css`, `@weasel-js/theme/fonts.css`, `@weasel-js/core/style.css`, and `@weasel-js/ui/style.css`; renders `IconRegistryProvider`, its own color-mode provider, `ThemeProvider` with `defineTheme({ name: 'skulkr-dashboard' })`, and `WeaselProvider` around the pages. Calls core's `warmPrograms` through an optional cast, since 2.0.0 lacks it. |
| `src/audits/auditScene.ts` | `createScene` with two system layers (`'map'`, `'breath'`) and `RectPose`; registers one node painter (`nodeShapesOf(scene).register(AUDIT_PAINTER)`). `syncAuditScene` makes the scene hold exactly the current specs inside `scene.untracked`, so no refresh enters history, keeping node ids so the selection survives. |
| `src/audits/Treemap.tsx` | A `SceneCanvas` with `features={[pick]}`, `selection`, `layers` (`scene: { cache: true }`, and a selection outline with `follow: 'shape'` and `mask: { hidden: 0.35 }`), `backgroundFill`, `animator`, `onHover`, and `layerVisibility` showing the map only. A second `SceneCanvas`, no features, shows only the breath layer, faded by a CSS animation. The loupe is hud's `useLoupe`. |

The rest of the page is the UI kit by subpath: `Tooltip` (anchored with `anchorRect`), `LiveQuantity` and
`QuantityText` over `@weasel-js/quantity`, `DataGrid`, `Tree`, `Tabs`, `Slider`, `Popover`, `ItemList`,
`ResizeHandle` between the panes, and `Prefs`. Charts use `@weasel-js/scale` (`niceDomain`, `stepTicks`, `tickStep`,
`warpScale`), and the queue's selection `@weasel-js/select` (`select`, `intentOf`).

**Ahead of its pin.** Its README lists features it needs that were unreleased when written, and serves them through
the alpo link: the round HUD lens, `Tooltip`'s `anchorRect`, `LiveQuantity`, `outline.mask`, `QuantityText`'s `hang`,
`rarityTones` and `toneAt`, and `warmPrograms`. The commits it names are all in 2.1.0.

| Takes | Leaves out |
|---|---|
| A scene as a live view: `createScene`, untracked sync, a registered painter, layer caching | A document: no saving, no history, no editing presets but `pick` |
| The UI kit for every panel, quantities that tick, scales for charts | A frame: neither `EditorShell` nor labkit |
| hud's loupe, the animator | |

To build something like it, read [§3.1](../03-the-scene/01-a-scene.md), [§3.12](../03-the-scene/12-changing-a-scene.md)
(untracked writes), [§4.6](../04-drawing/06-painters.md), [§4.5](../04-drawing/05-render-layers-and-slots.md),
[§11.1](../11-app-chrome/01-the-ui-kit.md), [§11.8](../11-app-chrome/08-the-loupe.md),
[§2.5](../02-foundations/05-numbers-with-units.md), and [§10.2](../10-other-spaces/02-scales-and-charts.md).

## Read from

Each project's checkout, read 2026-12-13. segmento: `README.md` ("Layout", "In the lab", "Snap"), `package.json`,
`.alpo.json`, `.gitignore`, `packages/segmento/package.json`, `packages/segmento/src/bend.ts`, the imports of
`packages/segmento/src`, `apps/lab/package.json`, `apps/lab/vite.config.ts`, `apps/lab/src/main.tsx`, `pages.ts`, and
`useLabHistory.ts`, and the imports of `apps/lab/src`. agnew: `README.md`, `CLAUDE.md`, `package.json`,
`packages/agnew/package.json`, `apps/lab/package.json`, `apps/lab/vite.config.ts`, `apps/lab/src/main.tsx`,
`App.tsx`, `instrument.tsx`, `ArtLoupe.tsx`, and `session.ts`, and the imports of `apps/lab/src`. lbx-editor:
`README.md`, `CLAUDE.md` ("Architecture", "Weasel integration", "Current state"), `package.json`, `src/main.tsx`,
`App.tsx`, `labelRender.ts`, `useCanvasLayers.ts`, `LayersPanel.tsx`, and `EditorStatusBar.tsx`, and the imports of
`src`. tracey: `README.md`, `package.json`, `vite.config.ts`, `scripts/tracey.ts`, `src/bake/bake.ts`,
`src/runtime/outline.ts`, `src/lab/main.tsx`, and `src/lab/outline.tsx`. skulkr: `CLAUDE.md`, `package.json`,
`dashboard/README.md`, `dashboard/package.json`, `dashboard/.alpo.json`, `dashboard/vite.config.ts`,
`dashboard/src/main.tsx`, `src/audits/auditScene.ts`, `auditPainter.ts`, and `Treemap.tsx`, and the imports of
`dashboard/src`. In this repository: `packages/labkit/package.json`, `packages/ui/package.json`,
`packages/labkit/src/lab/labProps.ts`, `lab/LabShell.tsx`, `lab/LabSwitcher.tsx`, `instrument/types.ts`,
`trial/trialHistory.ts`, `state/usePersistedState.ts`, `state/view.ts`, `chrome/types.ts`,
`chrome/trialActions.tsx`, `loupe/index.ts`, and `loupe/lens/LabLoupe.tsx`; `packages/editing/src/presets.ts`;
`packages/core/src/barrel/canvas.ts`; `packages/geom/src/warp/index.ts` and `booleans/index.ts`; and, for what each
release holds, the history of `packages/labkit/src/loupe` and `packages/geom/src/warp/index.ts` against the 2.0.0
and 2.1.0 release tags (2026-12-13).

Not yet covered here, and still to be read from the source: segmento's Snap page (`apps/lab/src/snap/`) and its
worker, agnew's `Picture.tsx` and panels in full, lbx-editor's tool factories (`src/useLabelTools.ts`) and print
path (`src/usePrintJob.ts`, `src/printRender.ts`), tracey's route editing (`src/lab/route/`), and skulkr's Scour page
(`dashboard/src/saturation/`) and server plugin.
