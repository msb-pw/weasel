# 54. segmento: a lab for tuning an algorithm

segmento designs a segment display that can show a given set of glyphs from a font. It cuts the glyphs' outlines
into atoms, the smallest regions they divide a cell into, and merges atoms greedily into segments; every merge is
kept, so the number of segments is a slider over that history. The project is two npm workspaces: `segmento`, the
algorithm, with no DOM, and `@segmento/lab`, a labkit lab of two pages for tuning it, which is what this chapter
reads. It reads segmento at 5dcbf43 (2026-11-21), a repository of its own that installs weasel 2.0.0 from npm, so
nothing here is quoted: modules and functions are named in prose, and each claim is from the source unless it says
the app's README.

[Outside it](reference/16-apps/02-outside-it.md#segmentos-lab) lists the lab's manifest and every name it imports.
Its parts, and the chapters that taught what each is built on:

| Part | Where | Built on | Chapter |
|---|---|---|---|
| The instrument and the lab | `main.tsx`, `snap/main.tsx` | `defineInstrument` and `<Lab>`, one instrument and one trial a page | [33](33-instruments-and-trials.md) |
| The levers | `config.ts`, `fitConfig.ts`, `snap/config.ts` | `f.schema` with sections, ranges, log scales, and an auto field | [20](20-schemas-and-stores.md), [21](21-one-schema-every-surface.md), [33](33-instruments-and-trials.md) |
| The font control | `FontPicker.tsx` | A `LeafRenderer` given to `<Lab renderers>`, drawing ui's `Select` | [Reference](reference/13-app-frames/02-labs.md#config-and-the-control-panel) |
| Pages | `pages.ts`, `index.html`, `snap.html` | `<Lab pages>` | [34](34-labs-pages-annotations-presenting.md) |
| Readout and Preview | `sections.tsx` | Sidebar contributions under the instrument's `chrome` | [34](34-labs-pages-annotations-presenting.md) |
| Undo | `useLabHistory.ts` | `useTrialHistory` and a `TrialHistorySource` of the app's own | [7](07-history-and-undo.md), [33](33-instruments-and-trials.md) |
| View state | `Workspace.tsx`, `sections.tsx`, panels in `views/` | `usePersistedState` | [Reference](reference/13-app-frames/02-labs.md#persistence) |
| Saving a trial | `trialFile.ts`, `views/TrialButtons.tsx` | Nothing of the engine's: a JSON format of the app's own | [11](11-saving-and-loading.md) |
| Glyph outlines | `fonts.ts` | `@weasel-js/font`'s outline registry | [26](26-text.md) |
| Components | `views/`, `Workspace.tsx` | ui's `Icon`, `Select`, `EffectList`, `ResizeHandle`, and `SegmentedBar` | [30](30-the-ui-kit.md) |
| The algorithm | `packages/segmento` | `@weasel-js/geom`: booleans, `pathFaceArrangement`, and the warp that bends a glyph | [24](24-paths.md), [25](25-nodes-that-follow-other-nodes.md) |

What it leaves out says as much. The lab has no scene and no `<SceneCanvas>`: the big cell and the edit views are
SVG, and the glyph grid and Preview paint 2D canvases themselves (`CellCanvas`). It declares no `canvas` or `stage`
capability, and its views handle their own pointer events rather than binding gestures to actions on a dispatcher
([Chapter 13](13-bindings-and-the-dispatcher.md)). The trial is a frame for settings, state, undo, and storage, and
the picture is the app's.

## Levers

**One schema holds every parameter a person may turn.** `config.ts` declares the main page's levers with labkit's `f`,
under headings set by `.section()`: Font, Segments, Outline, the fit levers' own (Snap, Anchor, and Match; Join;
Grab; Match; Features), and Shape. Each leaf is a prefs leaf ([Chapter 20](20-schemas-and-stores.md)), so the trial's
panel draws it the way [Chapter 33](33-instruments-and-trials.md) showed: a number with both bounds is a slider, and
most leaves carry a `describe` sentence saying what the lever does, in its units. Count is
a slider from 1 to 10,000 on `.scale('log')`, with `.stops` at the counts people try, and Glyphs takes
`.debounce(400)`, so typing a set waits for a pause before it lands.

The levers differ most in what a change costs. `useDesign` places the glyphs on the main thread and sends the rest to a
worker, which builds atoms and the merge history, keeps them, and answers each cut. Each lever enters that pipeline at
one point, and everything after it runs again:

```mermaid
flowchart LR
  font["Family, Weight, Italic,<br/>Glyphs, Align"] --> place["placeGlyphs<br/>main thread"]
  place --> build["build: runEdits, atomize,<br/>buildHistory<br/>a fresh worker"]
  merge["Segments and Outline levers,<br/>fit levers, the trial's state"] --> build
  build --> cut["cut: cutAt, then straighten<br/>the same worker"]
  count["Count, Straighten,<br/>Error budget"] --> cut
  cut --> draw["outline<br/>main thread"]
  shape["Gap, Corner"] --> draw
```

| Levers | A change reruns |
|---|---|
| Family, Weight, Italic, Glyphs, and Align (`align`, how glyphs sit in the cell) | Placing the glyphs (all but Align load outlines first), then a build |
| Min area, Compact, Stroke weight, Keep glyphs distinct, and Mirror symmetric | A build, in a new worker |
| Align (`alignReach`, how far Align may move a glyph), Weld, and Tie reach | A build, since the edits run again in it |
| The fit levers, Reflow through Feature terminal size | A build, since Fit edits run them |
| Count, Straighten, and Error budget | A cut of the history the worker kept |
| Max stroke error | Which count is suggested, and a cut while Count is auto |
| Gap and Corner | Each segment's drawn outline, on the main thread |
| Match tolerance and Likeness | Nothing until Suggest ties or Suggest blends asks the worker |

`useDesign` starts a fresh worker for every build and terminates the last, so, in its comment's words, work for a build
no longer wanted stops instead of holding up the next. labkit's `job` capability runs async work too, but folds its
results into the trial's state ([Chapter 33](33-instruments-and-trials.md)); segmento's results are atoms, a merge
history, and a display, rebuilt from the config and state whenever either changes, and none of them is stored.

**Choosing what a person sees.** The lab, not the library, decides how a parameter reads in the panel:

| Lever | In the panel | What the library takes |
|---|---|---|
| Keep glyphs distinct (`distinct`) | A checkbox | `collisionPenalty`, the cell's area when on and 0 when off |
| Stroke weight, Error budget, Falloff, Position | Percent | A fraction from 0 to 1 |
| The fit levers | Flat keys under Join, Grab, Match, and Features | `FitRules`, with `grab`, `match`, and `feature` nested, built by `fitRules(config)` |
| Their defaults | The schema's | The library's `FIT_RULES`, which `fitFields()` reads each default from |

So the library owns every default and the lab owns labels, ranges, and prose. `fitFields()` and `fontFields(family)`
are functions that return groups of leaves, spread into each page's schema, which is how the two pages declare the
same levers once. Family has a control of its own: `<Lab renderers={{ family: familyControl }}>` replaces the text
field at that path with a `LeafRenderer` that draws ui's `Select` over the fonts loaded, with entries to show the
system's fonts and to load a font file ([ControlPanel](reference/13-app-frames/02-labs.md#config-and-the-control-panel)).

**Two kinds of auto.** Align (`alignReach`) and Weld offer Auto as one option of an enum, and `useDesign` resolves it
with the library's `alignFor(glyphs)` and `weldFor(glyphs)`, which read nothing but the number of glyphs. Count uses
labkit's auto instead ([Chapter 33](33-instruments-and-trials.md)): `.quote()` lets it be unpinned and read out
`auto · N`, and while it is, the config reads `undefined` and `useDesign` takes the fewest segments whose worst glyph's
stroke error is within Max stroke error. That number comes from curves the worker computes, which no resolver handed
the config can see, so `Workspace` says what Count came to with `reportAuto('target', …)` from an effect, as Chapter
33's routing lab did for its stub. The Readout's "suggested N" calls `setConfig('target', AUTO)` to unpin it again.

The levers leave one thing out. The edits a person makes by hand, the glyphs they lock, the outline they freeze,
and the segments they pin are the trial's state, not its config; the next sections read why that matters.

## Pages

**Two documents, one list.** The lab is two HTML entries, `index.html` and `snap.html`, both inputs of its Vite
build. Each mounts a `<Lab>` of its own with one instrument, a `storageKey` of its own (`segmento` and
`segmento-snap`), and `pages={LAB_PAGES}`, so the title in each header is a menu that opens the other, as
[Chapter 34](34-labs-pages-annotations-presenting.md) taught. `pages.ts` keeps the list once: `PAGES` gives each page
a `value` beside its `href` and `label`, and `LAB_PAGES` maps it to the `{ href, label }` that labkit takes. The
`value` is the app's, and the trial file below uses it to name the page a file came from.

Both pages pass `addTrial={false}`, `zoom={false}`, and `menuBar={false}`, so each page holds one trial, with no
add-trial button, zoom control, or menu bar.

**The whole pipeline, and one stage pulled out of it.** The Segmento page runs every step: place, edit, cut into atoms,
merge, cut at a count, straighten, and draw. The Snap page takes one stage apart, the tools that reshape a glyph's
outline by hand, and runs them on two glyphs, a mover and a reference, with nothing after them:

| | Segmento | Snap |
|---|---|---|
| Instrument | `segmento`, state `LabState` | `snap`, state `SnapState` (mover, reference, strokes) |
| Levers | `fontFields(DEFAULT_FAMILY)`, the segment and shape levers, and `fitFields()` | `fontFields(ABRIL)` and `fitFields()` |
| What it draws | The display, the glyph grid, the edits, and the error curve | The mover over the reference, with Before and After views |
| Chrome | Readout and Preview above Settings, and `labLoupe` through `labChrome` | Settings alone |

The stage is the same code on both pages. A Fit edit on the Segmento page opens `FitPane`, which draws the Snap page's
`SnapView` with the same tools, and both pages run a stroke through the library's `fitStroke`. The app's README says a
new tool is one entry in `snap/tools.ts`, one in the toolbar's list, and a case in `fitStroke`, and then it is on
both. What the pages do not share is their records: the fit levers are the same leaves on both, but each page stores
its own values under its own key, so a Reflow tuned on Snap is not what the Segmento page reads.

**Sidebar sections that read the design.** Readout and Preview are contributions under the instrument's `chrome`, in
the `sidebar` region with `start: true`, so they sit above Settings ([Chapter 34](34-labs-pages-annotations-presenting.md)).
Each is an `item` whose body is a component rendered inside the trial, where `useTrialState()` would give it the
config and the state. What the Readout shows is neither: it is the design the worker built. So `usePublishDesign` puts each
trial's design in a module-level map keyed by `useTrialId()`, and the sections read it with `useSyncExternalStore`.
The loupe is labkit's `labLoupe`, added to the lab's own regions through `labChrome`.

## Undo and state outside the trial

**Where each kind of state lives.** Of the places the lab keeps state, only the first two are the trial's:

| What | Where | Undone | In a trial file |
|---|---|---|---|
| Levers | The trial's config | Yes | Yes |
| Edits, locked glyphs, Freeze and Thaw strokes, pinned segments | The trial's state, `LabState` | Yes | Yes |
| How the lab is viewed: sort, shading, the glyph column's width, the open edit, Preview's text, saved glyph sets | `usePersistedState`, one record each, scoped to the trial | No | No |
| The undo stacks | `usePersistedState('history')` | No | No |
| Atoms, the merge history, the cut, and the fit score | The worker and React state, rebuilt from config and state | Follows the two above | No |
| Font files a person loaded | IndexedDB, database `segmento-fonts`, the 12 newest | No | Named, not held |

**State holds what a person did, never what came of it.** An edit is an `EditSpec`, one of tie, copy, blend, move, fit,
and feature, naming its glyphs by their characters; a Freeze stroke is the points the brush passed through; a pin is
the outline the segment had. `resolveEdits` turns characters into indices for each build and leaves out a glyph the
set lacks, so editing the glyph set keeps the edits, and since every build runs them again at the current levers,
moving a lever after making an edit changes what the edit did. The Snap page does the same: `replay` runs a glyph's
strokes in order against the glyph as the font draws it, so moving Reflow bends every stroke again.

**A history of the app's own.** Both instruments declare `undo: { snapshotOn: [] }`, so the trial takes no
snapshots, and call `useHistory(ctx, read, gesture)`, which builds a `TrialHistorySource` and hands it over with
`useTrialHistory`. From then on the trial's Undo and Redo buttons and keys step it
([Chapter 33](33-instruments-and-trials.md)). It works by diffing renders, not by recording writes:

- An entry is a snapshot of the config and the state together. After every render an effect compares the new pair
  with the last and names what changed: the config paths that differ, plus the keys a **state gesture** function
  returns for the state.
- A change whose name matches the last one's, within 600 ms, joins its step, so a slider's drag is one step; a state
  gesture that returns `null` is always a step of its own. At most 100 steps are kept.
- `undo` and `redo` write each setting that differs back through `setConfig` and the state through `setState`, and
  mark the render that follows as the restore, not a new step. `record` does nothing, since the diff has already seen
  any settings write.
- The stacks are kept with `usePersistedState`, so a reload can still undo what came before it.

What labkit's rule cannot do is see inside the state: a settings write coalesces by its path, but a `setState` is one
step. The Segmento page's state gesture, `labGesture`, gives an edit's fields paths of their own:

| Change | Step |
|---|---|
| A glyph locked or unlocked; a stroke painted; a segment pinned or unpinned | Its own |
| An edit added, deleted, or reordered | Its own |
| An edit's source, box, glyph, or strokes | Its own: a tie's source picked, a box drawn, a fit's glyph picked or stroke made |
| Any other field of an edit, such as a move's offset or its members | Joins writes to the same field of the same edit, keyed `<edit id>.<field>` |

The Snap page's `snapGesture` makes picking a glyph and making a stroke a step each. A drag on a view keeps its
progress in the view's own React state and calls `setState` once, on release, so a box drawn or a stroke painted is
one write and one step, where Chapter 33's handles used `draftState`. One case the history cannot undo: Count left on
auto reads `undefined`, which `restore` skips, so undoing back to a moment when Count was on auto leaves it pinned at
its current value. The code's comment and the app's README both say so.

## Saving a trial to a file

labkit keeps a trial between visits and saves snapshots inside the lab's own storage, and its title bar copies the
settings as JSON ([Chapter 33](33-instruments-and-trials.md)). None of its trial actions writes a file that holds a
trial's state. segmento's
Save trial and Load trial… buttons, from `useTrialFile(ctx, page, read)`, do:

| Field | Holds |
|---|---|
| `segmento` | The page the file came from, a `value` from `PAGES` |
| `version` | `1` |
| `saved` | When, as an ISO date |
| `config` | The trial's config as `ctx.config` gives it |
| `state` | The trial's state |

The file is named for the page, the font family, and the time, such as `segmento-lab-inter-20261121-0930.json`. Loading
one checks its page first and refuses a file from the other page, or one that is not a trial, with a sentence under
the buttons saying why. It then writes each saved setting the current config has a key for, and the state through the
page's reader, `stateOf` or `snapStateOf`, which fills what an older file lacks; `stateOf` also reads a file saved
when the state held ties alone as tie edits. A `.json` file dropped on the Segmento page loads the same way, and any
other file dropped there is taken as a font. The app's README and the hook's comment say a load lands as one undo
step.

What the file leaves out follows from the table above. It holds no undo history and no view state. It names its font
and does not hold it, so a font loaded from a file has to be loaded again first, as the README says. An auto Count is
`undefined` in the config, so it is left out of the JSON, and loading leaves Count as it was.

The format is the app's because a lab has no document for the engine to serialize. [Chapter 11](11-saving-and-loading.md)'s
files are a scene's, with its history and document values; a trial is a config and a plain state, and the frame
around it is the lab's. What segmento adds over labkit's snapshots is a file that, in its doc comment's words, is
enough to rebuild the trial on another visit or machine. Its two checks belong to this lab's shape: the page, because
two pages keep states of different shapes, and the reader, because the state has changed shape since files were
first saved.
