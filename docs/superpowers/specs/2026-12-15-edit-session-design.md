# One edit session for controls

For whoever builds it, and for anyone writing a control that edits a value by dragging, typing or stepping.
Answers: what one edit is, how each way of ending it reports, and how a pointer drag drives it.

Status: approved, its questions ruled (Mike, 2026-12-15), and all seven stages built (see Migration). "The problem" and "How it works
today" describe the code before stage 1, from reading it.

## Verdict

The starting idea was one session that owns preview, commit and cancel, ends once however it ends, and runs as an
action on the dispatcher. It is two things, and only the first is ready to build:

1. **The edit**: a value transaction with no DOM in it. It fixes most of the defects and needs nothing new beneath it.
2. **The drag**: a dispatcher action that drives an edit. It fixes fewer defects, and the dispatcher cannot host a
   slider yet. A `drag` opens only after 4 px of travel (`DRAG_THRESHOLD_PX`), and an ongoing action bound to the press
   is refused (`invokerFit` answers `'misbound'`). That gap is closed first, in stage 4.

The edit lands first, under the pointer sessions controls have now. If the drag part fails its benchmark, the edit stays.

In code the edit half is `createControlEdits`, not `createEditSession`: "editing session" already means entering a
path or a text box (`docs/editing-sessions.md`).

## The problem

`docs/conventions.md` ("Edit callbacks") defines `onInput`, `onChange` and `onCancel`. Each control then works out for
itself when an edit has begun, what it began from, whether it changed anything, and what each ending sends.

**Count.** The evidence file has 207 records. I read each one and asked: did a drag or an edit end wrongly, end twice,
never end, or land on the wrong value? 135 did (65%). Another 19 are the same failure on a press that edits nothing (a
HUD button, a menu's opening press, a click guard). 53 do not belong (hover, tooltips, geometry, CSS). These are
records, not distinct bugs: several Timeline ones describe the same bug. Each of the 135 is counted once, under its
main cause:

| Cause | Records |
|---|---|
| A cancel is lost, commits, or puts back the wrong value | 28 |
| The target or the rest of the value changed mid-edit | 26 |
| Disabled or read-only mid-edit, or the callback withdrawn | 20 |
| Released at the start, or a change that changed nothing | 17 |
| A key edit during a drag | 10 |
| Other: two owners of one press, wrong window, guard out of step | 10 |
| Second pointer | 5 |
| Unmount | 5 |
| The draft a commit-only caller sees | 5 |
| Undo grouping | 5 |
| The release point ignored | 4 |

Examples:

- `d-0e6e8dc0a8` (high): a band seam released where it started left its draft set, and the editor stopped taking presses.
- `d-7126207b01` (high): tracks shifted during a key drag, and the result replaced a different track.
- `d-e45b65169a`: a canceled pointer committed an `InlineRange` drag.
- `d-b0ba2af502`: a slider's release overwrote an arrow-key edit made during the drag.
- `d-e593dabb13`: a slider disabled mid-drag still committed.
- `d-777354311f`: a hold removed the Timeline callback that the putback needed, so the preview stayed.
- `d-38f983cabc`: Escape on an opacity drag sent back a rounded alpha, not the original.
- `d-c7cc0a6835`: releasing a list cut undid the owner's change to a different cut.
- `d-c9a721b041`: two fingers on two gradient handles shared one start value.
- `d-8ce8f639c4`: a timeline scrub ignored where the pointer was released.

Most are fixed, one control at a time. Of the 14 still marked open, ten Timeline ones read as fixed in the tree
(`d-0e498c3719`, `d-c31c1e0103`, `d-bc725bcaff`, `d-109364774c`, `d-a1a3f29749`, `d-3dd46fb926`, `d-ddc9cd62a0`,
`d-dbdee7483d`, `d-842e8587ea`, `d-46fb4e2c40`).

**The same faults are still in the tree**, found by reading:

- The release point is dropped by `useThumbDrags` (except to decide a drop-off), `useRegionDrag`, `useLayerGesture`
  and `useBandDraft`. It was fixed separately in `TimeRuler`, `useFloatingPlacement`, `ResizeHandle` and `useKeyDrag`.
- `ResizeHandle` commits when its drag is canceled, calls `onChange` even for Escape, and has no `onCancel`.
- `commitTyped` (`NumberField/useUnitTyping.ts`) sends `onInput` and then nothing when typing returns to the start.
- `useRangeEdit` does not hear a window blur, which cancels every other drag.
- `useBandDraft`'s `dropAtRelease` works around a slider that reported nothing when released at its start. The slider
  now cancels there, so the workaround and its comment are out of date.
- `cutDragSession.ts` and `segmentSweep.tsx` each listen for Escape because "the dispatcher hears no keys". The
  dispatcher's pointer session has taken Escape itself since `openPointerSession` gained its `escape` default.

## How it works today

| Piece | Decides |
|---|---|
| `packages/ui/src/useEditDraft.ts` `useEditDraft` | What a commit-only caller sees. Not when an edit begins, or whether it changed anything |
| `packages/ui/src/components/GradientEditor/handleOverlay.tsx` `useOverlayEdit` | Nearly a whole edit: start, previewed or not, cancel, abandon. Private to the gradient and mesh handles |
| `InlineRange/useRangeEdit.ts`, `ColorField/ColorChip.tsx`, `NumberField/useUnitTyping.ts` | Each its own edit, for a native range, a native color input and typing |
| `CurveEditor/useLayerGesture.ts` with `layerHost.ts` | An edit over a curve layer's state, with its own draft |
| `Timeline/laneEdits.ts` `bindLaneEdits`, `Timeline/useKeyDrag.ts`, `Timeline/useLaneGraphEdits.ts` | An edit to one key inside a track list, with separate dope-sheet and graph versions |
| `packages/routing/src/interactions/pointerSession` `openPointerSession` | One pointer from press to release: identity, capture, Escape, blur, a missed release |
| `handleDrag`, `thresholdDrag` (routing) | Local coordinates; the threshold between a click and a drag |
| `useGestureDispatcher` (routing) | Which surface hears a press, which binding wins, and one action per gesture |
| `ItemList/cutDrag.tsx`, `Segmented/segmentSweep.tsx` | The two ui drags already on a dispatcher, each with three providers around it |

17 ui source files open a pointer session by a plain call to `openPointerSession` or `startThresholdDrag`. An 18th,
`handleOverlay.tsx`, uses `useHandleDrag`.

## The edit

It lives in `@weasel-js/ui-input` (`src/controlEdits.ts`): control rules with no React and no DOM, which `ui`, `hud`,
`labkit`, `menu` and `routing` already depend on. It imports only `deepEqual`. A player that draws a slider gets it
without any editor, and one that draws no control never imports it. The React binding, `useControlEdits`, replaces
`useEditDraft` in `packages/ui/src`.

```ts
export interface EditCallbacks<V> {            // moves here; ui keeps re-exporting it
  onInput?: (next: V) => void;
  onChange?: (next: V) => void;
  onCancel?: () => void;
}

/** The part of a value one edit changes. Made for that edit, so it may remember what it last wrote. */
export interface EditPart<V, P> {
  /** The part as it stands in `whole`, or undefined once it is gone. */
  read(whole: V): P | undefined;
  /** `whole` with only this part changed. */
  write(whole: V, part: P): V;
}

export interface BeginOptions<P> {
  /** What the control drew at the start, where that differs from the value (4.2 drawn on the stop at 4).
   *  An edit that ends here changed nothing. Default: the part itself. */
  drawn?: P;
  /** The value stands for several: any result is a change, and a cancel has nothing to put back. */
  mixed?: boolean;
  same?: (a: P, b: P) => boolean;              // default deepEqual
}

export interface Edit<P> {
  readonly from: P;
  readonly open: boolean;
  /** Where the edit has reached: what the owner wrote back since the last input, else that input. */
  now(): P;
  input(next: P): void;
  /** As `input`, shown by the control but not sent to `onInput`. */
  draft(next: P): void;
  commit(next?: P): void;                      // default now()
  cancel(to?: P): void;                        // default `from`
}

export interface ControlEdits<V> {
  /** Null while another edit is open, or while the control refuses edits. */
  begin(part?: undefined, opts?: BeginOptions<V>): Edit<V> | null;
  begin<P>(part: EditPart<V, P>, opts?: BeginOptions<P>): Edit<P> | null;
  /** A whole edit at once: a key step, a click that inserts. False when `begin` would refuse. */
  step(next: V): boolean;
  step<P>(next: P, part: EditPart<V, P>, opts?: BeginOptions<P>): boolean;
  /** Callbacks for a control nested in this one, whose edits drive the edits `open` begins. `key` names the nested
   *  control. `over` says the edit it was driving has ended without it. */
  nested<P>(key: unknown, open: () => Edit<P> | null): Required<EditCallbacks<P>> & { readonly over: boolean };
  readonly active: boolean;
  /** What to draw: the owner's value, or the draft over it for a caller with no `onInput`. */
  shown(over?: V): V;                          // `over`: the value of the render in progress
  /** After each render: cancels if the control now refuses, drops the edit if its part is gone. */
  sync(): void;
  /** Cancels what is open. For an unmount or a change of owner. */
  end(): void;
}

/** The value, callbacks and hold, read live. */
export interface EditHost<V> {
  value(): V;
  callbacks(): EditCallbacks<V>;
  refuses(): boolean;
  redraw(): void;
}
export function createControlEdits<V>(host: EditHost<V>): ControlEdits<V>;

// packages/ui/src/useControlEdits.ts
export function useControlEdits<V>(value: V, cb: EditCallbacks<V>, opts?: {
  refuses?: boolean;
  /** What the value belongs to. A new owner ends the old owner's edit. */
  owner?: unknown;
}): {
  shown: V;
  edits: ControlEdits<V>;
  /** For a control nested in this one: its three callbacks, driving an edit of this value. */
  callbacks: Required<EditCallbacks<V>>;
};
```

Six rules hold it together:

1. **An edit opens at its first input, not at the press.** Until then there is nothing to cancel and nothing is sent.
2. **An edit is closed before its last callback runs.** A callback that throws, unmounts the control or starts another
   edit finds it over. Calls on a closed edit do nothing.
3. **A write changes only its part of the value as it is now.** Previews, the commit and the putback all go through
   `part.write(host.value(), …)`, so the owner's other changes survive.
4. **A hold closes `begin`, never the callbacks.** The putback always has somewhere to go.
5. **An edit reports to the owner it began under.** The hook keeps the callbacks from the last render with that owner.
6. **One edit at a time.** A second pointer or a key step gets `null` or `false`.

A nested control puts back its own start, which can be rounded, and then calls `onCancel`. The outer edit then puts
back its exact start. This replaces the hand-kept starts in `OpacityRange`, `ColorField` and `useDetents`.

**What stage 1 changed here.** The hook's `callbacks` edit the whole value, so a nested control that edits one stop or
one lane's keys could not have kept rule 3. `nested` is that with a part, and `callbacks` is `nested` over the whole.
It also ignores what a nested control goes on sending after the outer edit has ended, which would otherwise open a new
edit on the new owner. `from` is read at the first input, not at `begin`, by rule 1.

**What the later stages have to mind**, from writing each on paper against this API:

- **Timeline on the driver (stage 5).** Its keys are refused from the press (ruled 2026-11-20), through
  `edits.active`. Settled in stage 4: `begin` is called at the press whichever way a drag opens, so the edit is active
  from there ("The drag", below). A plain `opens: 'travel'` drag does it, with no hook and no threshold of its own.
- **A timeline row leaving (stage 5).** React runs a removed lane's cleanup before any effect of the render that removed
  it, so a cancel sent from there puts the key back on the tracks as they were, the removed one included. The timeline
  holds the pointer drag itself and asks the lane's `live` in a layout effect; `useControlDrags` has to ask it there too.
- **`editRun` (stage 4).** It must place the release point only if that differs from where the pointer last was, the
  press included. Placing it always would make a plain click on a thumb at 4.2 commit the step at 4.
- **What a drag's release and cancel carry (stage 5).** The driver keeps `editRun`'s release rule, and takes `released`,
  for a release that means something a move there does not (a thumb dropped off its track), and `restore`, for a curve
  layer whose gesture answers what a cancel puts back.
- **A control that sends whole lists (stage 3).** A nested slider hands its owner every thumb, so the outer part has to be
  the entries its first input moved. `GradientStops`, `useBandEdits` and `useScaleEdits` each work that out by
  comparing that input with what is drawn; a part over the whole list would put back entries the owner changed.

## How each ending reports

"Sent" means the edit has sent something to `onInput`. Callbacks fire left to right.

| Ending | Nothing input yet | Sent | Drafted only |
|---|---|---|---|
| Release, value changed | – | `onInput(release point)` if it differs from the last, `onChange(final)` | `onChange(final)` |
| Release where it began | nothing | `onInput(from)`, `onCancel()` | `onCancel()` |
| Escape (the key goes no further) | nothing | `onInput(from)`, `onCancel()` | `onCancel()` |
| `pointercancel`, lost capture, a new press on the same pointer, window blur | nothing | as Escape | as Escape |
| Release the document never saw | nothing | as a release, at the move that showed it | as a release |
| Focus leaves, during a drag | – | nothing; the drag goes on | nothing |
| Focus leaves, while typing | nothing | commits, as a release | commits |
| Disabled or read-only | nothing | as Escape, after that render | as Escape |
| Owner changed | nothing | as Escape, to the old owner's callbacks | as Escape |
| Target removed from the value | nothing | `onCancel()` alone | `onCancel()` |
| Unmount, or the drag's row no longer drawn | nothing | as Escape | as Escape |
| Second pointer | ignored | ignored | ignored |
| Key edit during a drag | refused, default prevented | same | same |

A mixed value sends `onCancel()` alone, as the conventions say.

Checked against what is already decided:

- **Agrees with** `docs/conventions.md`; the Timeline and gradient rulings on a release at the start (2026-11-22,
  2026-12-01); the refusal of Timeline keys during a press (2026-11-20); the blur and missed-release rulings
  (2026-11-24); and `UnitField` committing typed text on unmount (2026-12-02).
- **Changes the 2026-11-26 Timeline ruling**, under which an unmounted drag reports nothing because its tracks may no
  longer be the consumer's. Rule 3 removes most of that reason. A removed row now sends `onCancel()` alone, so a caller
  that opened a transaction can close it. That one is my call. Unmounting the whole Timeline is question 3.
- **Changes `CurveEditor` and the gradient and mesh handles**, which call `onCancel` for a press canceled before it
  moved. Under rule 1 they call nothing. My call.
- **Adds one `onCancel` to `UnitField`**, when typing returns to its start. My call.

The release-at-start row is in no convention yet, only in rulings. Stage 1 writes the table into
`docs/conventions.md`.

## The drag

An edit does not know what is driving it. Keys, typing, wheels and native inputs call it directly: a control's keys
belong to its focused element, and the dispatcher listens on the window. Pointer drags go through one driver.

**First, a press the dispatcher can follow.** An ongoing action bound to `pointerDown` becomes legal. It starts at the
press, receives the pointer's moves, and ends at its release, with no threshold. The recognizer marks that press as
spent, as it does for a multitouch, so it opens no `drag` and makes no click. `invokerFit` stops answering
`'misbound'` for it. An immediate `pointerDown` action behaves as it does now, and an existing binding changes only if
it was already an error.

**Then, the driver**, in `@weasel-js/routing` beside `sweep`, with its hook in `@weasel-js/routing/react`:

```ts
export interface ControlPress {
  /** The element pressed, from the event itself rather than a hit test. */
  element: Element;
  at: { x: number; y: number };                // client pixels
  event: PointerEvent;                         // to focus a thumb and prevent the default
}
export interface ControlDragRun {
  move(at: { x: number; y: number }, ctx: InvocationCtx): void;
  /** A commit carries where it was released, and whether the pointer moved since the run last heard where it was. */
  end(how: 'commit' | 'cancel', release: { at: { x: number; y: number }; moved: boolean; ctx: InvocationCtx } | undefined,
    why: 'release' | 'missed' | 'click' | 'escape' | 'lost'): void;
  /** Asked after each render; false cancels: its row was folded away, its mode changed. */
  live?(): boolean;
}
export interface ControlDrag {
  id: string;
  label: string;
  /** When the run hears its first move: 'press' at any travel, 'travel' past the drag threshold, leaving a click a
   *  click. Both begin at the press. */
  opens: 'press' | 'travel';
  /** Hears the press on its way down, ahead of every drag inside the root, and keeps one it takes from them. */
  phase?: 'capture';
  /** Null leaves the press to the next binding. */
  begin(press: ControlPress, ctx: InvocationCtx): ControlDragRun | null;
}
/** Answers a function that starts a drag from a press some handler heard, wherever it landed. */
export function useControlDrags(root: RefObject<HTMLElement | null>, drags: readonly ControlDrag[]):
  (press: PointerEvent | { nativeEvent: PointerEvent }, drags?: readonly ControlDrag[]) => boolean;

/** Drives `edit` from `place`, which answers null where there is no place to read (a hidden lane). */
export function editRun<P>(
  edit: Edit<P>, place: (at: { x: number; y: number }, ctx: InvocationCtx) => P | null,
  opts?: { pressed?: P; released?(release): P | null; restore?(): P | null; live?(): boolean; over?(): void },
): ControlDragRun;
```

- `useControlDrags` runs a pointer-only dispatcher over its own actions with no providers, as `usePageActions` does
  for keys. At rest it is one listener on the root for each phase its drags use, so none for a root with no drags: the dispatcher is built at a press and let go as the drag ends. It replaces the three-provider wrappers in `cutDrag.tsx` and `segmentSweep.tsx`.
- `editRun` places the release point before it commits, so no control can forget to.
- **`begin` is called at the press, for `'travel'` too.** It has to be, for three reasons. The edit must refuse the
  control's keys from the press. "Null leaves the press to the next drag" needs one moment when every drag is asked:
  asked past the threshold, a `'travel'` drag would lose to a `'press'` one listed after it, which had already taken
  the press. And a press nobody takes must be let go before the surface around the root hears it. It costs nothing,
  since an edit sends nothing before its first input. A click ends such a run with `'cancel'`, and the pointer is not
  captured before the threshold, so the browser's click lands where it was pressed.
- A press no drag takes is let go within the same event, and the root counts as no surface to a dispatcher around it.
  A list's reorder still starts from a label inside a row's control.
- Each drag binds with `ANY_MODS`, since Shift and Alt change a slider drag and a spec without `mods` would refuse them.
- `routing` is the home because the driver is gestures and DOM, and `routing` already depends on `ui-input`.
- **2D by choice.** `at` is client pixels because these are DOM controls. `ControlEdits` has no dimension: a kernel3d
  gizmo can hold an `Edit<Pose3>` and place it with its own ray.

**These stay off the dispatcher:**

| Drag | Why |
|---|---|
| Native range and color inputs (`InlineRange`, `ColorChip`) | The browser runs the drag and the picker. They use the edit only |
| `Properties/sliderStops.ts` | It watches a native range's drag and starts none |
| `ToolPalette/useToolCarry.tsx` | A carry crosses surfaces, and `startCarry` already owns it |

## How the controls map on

**Slider.** The value is the thumb list. A thumb drag's part is that thumb's value, a region's is two values, and
shift-all's is every value. `read` answers undefined once the list changes length, which is `useRecountWatch`'s rule.
`Thumb` gains an optional `id`; with ids a reorder of equal length is followed too (`d-65d7f63d92`). A track press
opens at the press and inputs at once. Drag-off removal commits a shorter list. `useDetents` passes
`drawn: index` and keeps its off-list value as `from`.

**Timeline.** One `ControlEdits<Track[]>` at the Timeline root, in place of one session per lane. A key drag's part is
that key's time. Its `read` and `write` are `bindLaneEdits`'s `moved` search: by the key object, then by the last
preview it wrote, then by index. Because the root owns the edit:

- a removed row means `read` answers undefined; a folded row or a switch to graph mode means `live()` is false;
- `revertsOnUnmount`, `foldedAway` and `putsBack` go, and so does `useKeyEditsHeldByPress`, since `edits.active`
  answers it for keys and the inspector alike;
- graph mode drives the same edit through `callbacks`, with the lane's keys as its part. A handle drag uses `draft`,
  which keeps its easing specs out of the consumer's cache and still reports its cancel.

**CurveEditor.** One `ControlEdits` per layer. `LayerGesture` keeps its public shape: `onMove(edit.now(), …)` feeds
`input`, `onCommit(edit.now())` feeds `commit`, and a custom `onCancel` result goes to `cancel(to)`. `now()` is today's
`working`. The edit begins before the layer handles the press, so a press that inserts a point is part of it
(`d-46046ee5b6`). Undo inside the editor still records on commit.

**GradientEditor.** The handles swap `useOverlayEdit` for `useControlEdits`, with each point as a part; a change of
gradient kind makes `read` answer undefined. `GradientStops` holds one edit for its slider, color and offset fields
through `callbacks`, with the stop being edited as the part. Delete asks `edits.active` in place of querying for
`[data-dragged]`.

**The rest.** `BandEditor` loses `dropAtRelease` and its shared-draft checks, because one edit covers seams and edges.
`ResizeHandle` becomes an ordinary edit (question 1). Its key step during a drag is refused; today it moves the drag's
base. `SpanStrip` and `TimeRuler` report seeks, which the conventions place outside this protocol: they take the
driver and keep their own `held` reporting. The reorder, tree, dock, panel and bar drags commit a drop and preview no
value, so they also take only the driver. `useRunScroll` moves to it too, so a scroll and a sweep compete as bindings.

**Native range.** `useRangeEdit` keeps its `input` and `change` listeners and holds one `Edit`. After Escape the
browser keeps dragging, and those inputs reach a closed edit and do nothing until the release. Its own release, loss
and Escape listeners are replaced by an uncaptured `openPointerSession`, which adds the missing blur.

**labkit.** `LensZoom`'s window listeners go: its undo key changes at `onChange` or `onCancel`. `useMarkGesture` and
`useWriteGestures` keep their time gap only for writes that arrive with no drafts.

**hud.** `zoomTrack`, `pinHandle` and `windowDrag` hold an `Edit` straight from `ui-input` and drive it from the
widget's `down`, `move`, `up` and `cancel`. `openPresses.ts` stays: it tracks button presses, not edits.

## Undo

The edit does not touch `packages/history`. It makes a promise history can use: after the first `onInput`, exactly one
of `onChange` or `onCancel` follows.

- **Recording on `onChange`** gives one entry per edit, with no coalescing.
- **Previewing into an undoable store** opens `history.beginJournal` on the first `onInput`, commits it on `onChange`
  and cancels it on `onCancel`. A canceled drag then leaves no entry (`d-0aa3049522`). Only one journal can be active
  on a history, and rule 6 fits that within one control.
- **Running an action**: `useActionEdit` keeps its API and is rebuilt on `useControlEdits`.
- **A coalescing window** is left for edits that really are separate. A held arrow key stays one entry per step, as
  ruled on 2026-11-15, and `history.coalesceMs` still merges them where an app asks.

## Alternatives considered

- **Make the ongoing action the transaction.** An `OngoingHandle` already ends once. But typing, a native range and a
  color picker have no gesture to own one, and a handle is told "commit" without knowing whether anything changed or
  what to put back. Each action would write those rules again.
- **One hook for pointer and value, `useDragEdit`.** It covers drags only, leaving keys and typing to coordinate with
  it from outside, which is where 10 of the defects came from. The HUD has no React to call it from.
- **Keep the controls as they are and add a shared conformance test.** The test is worth having and is in stage 1. On
  its own it finds each wrong copy but leaves about ten copies of the rules.
- **Let a second finger join the open edit**, as `useOverlayEdit` does. Two parts in one edit need a rule for one
  finger canceling while the other holds. The dispatcher also reads two fingers on one surface as a multitouch.
- **End a drag whenever the value changes underneath it.** A caller that echoes `onInput` changes it on every move.

## What it does not fix

- **Placement**: grab offsets, snapping to live stops (`d-f6d5a707bf`), clamping, an arc's gap (`d-11748889e3`).
- **`touch-action`**: a surface that leaves panning on still loses its pointer. It now cancels cleanly.
- **Presses that are not edits**: menu arming, `Select`'s opening press, the sweep's click guard, HUD buttons (the 19).
- **Undo order across stores**: `d-4c9160d08b`, `d-3d39612a9b`.
- **Identity the caller does not give.** A slider without thumb ids cannot see an equal-length reorder. A key that is
  rebuilt and moved in one render falls back to its index.
- **A text field unmounted mid-edit.** Whether it commits or drops its draft is still open in `docs/unruled.md`
  (2026-12-10). With this design either answer is one call.

## Migration

Each stage merges alone, with one changeset per visible change.

| Stage | Work | Deleted | Public API | Size |
|---|---|---|---|---|
| 1, landed 2026-12-15 | `createControlEdits`, `useControlEdits`, the conformance suite, the table in `docs/conventions.md`. Move `useActionEdit`, the gradient and mesh handles | `useOverlayEdit`, its `EditSession` | Adds to `ui-input` | medium |
| 2, landed 2026-12-15 | Slider, detents, `InlineRange`, `OpacityRange`, `ColorChip`, `GradientStops`, `BandEditor`, `UnitField`, `ResizeHandle`, `TokenPanel`'s scale | `useEditDraft`, `useRecountWatch`, `useLatestHandlers`, `dropAtRelease` | Adds `Thumb.id`, `ResizeHandle.onCancel`; behavior per questions 1 and 2 | large |
| 3, landed 2026-12-16 | Timeline and CurveEditor | `useKeyEditsHeldByPress`, the unmount flags, `layerHost`'s draft | Timeline reports a removed row; behavior per questions 2 and 3 | large |
| 4, landed 2026-12-16 | Ongoing actions on `pointerDown`; `useControlDrags`, `editRun`, `createSweepDrag`. Move the cut drag and the sweep | Two provider wrappers, two Escape listeners | Adds to `routing`, and an optional sink method to `gestures` | medium |
| 5, landed 2026-12-16 | Every value drag onto the driver | Their `openPointerSession` calls, `useEditDrag` | None | large |
| 6, landed 2026-12-16 | Reorder, tree, dock, panel, bar, run scroll and seeks onto the driver, with prefs-editor's palette and preview | Their `startThresholdDrag` and `openPointerSession` calls | Adds to `routing` ("What stage 6 added") | large |
| 7, landed 2026-12-16 | `LensZoom`, the HUD's drags | `LensZoom`'s listeners | None | small |

Stages 2 and 3 can go in either order. Stage 6 closes the TODO entry "the kit's own drags run outside a dispatcher".
The exceptions above go into `packages/ui/docs/concepts.md` with it.

Stage 1 as measured: `handleOverlay.tsx` went from 297 lines to 149. Both handle overlays pass all 38 cases of
`describeEditProtocol`. The property test passes 500 runs and fails when the putback is broken by hand. It also added
`meshHandlePoints` to `@weasel-js/renderer/mesh`, which a mesh handle's part needs to name the points it moves.

Stage 2 as measured: the non-test sources under `ui` and `ui-input` gained 1,048 lines and lost 1,195. `describeEditProtocol`
runs against a slider's thumb, region and whole list, `useDetents`, `InlineRange`, `OpacityRange`, `ColorChip`, a gradient
stop's place, color and opacity, a band editor's seam, band and range end, `UnitField`, `ResizeHandle`, and a token scale's
step and factor. It gained an entry, for typing and a color pick, and a drag that a native input runs. It found one live
bug: a `TokenPanel` held mid-drag swallowed the putback. `MeshEditor` and the number row's slider moved too, since they used
`useEditDraft`. `ColorField` keeps its own start over the two edits inside it.

Stage 3 as measured: the non-test sources under `ui` gained 672 lines and lost 640. `describeEditProtocol` runs against a
`Timeline` key, on a lane and on the graph, and its easing handle, and against `CurveEditor` and a custom curve layer. It
gained `drafts`, for the handle, which tells no `onInput` of its drag. Run on the code before the stage, 57 of the
timeline's 118 cases failed, and 22 of the curve editor's 74. `CurveEditor` holds an edit of its points over the layer's
edit of its state, of the one point that moved. A layer's `refuses` stays with the editor, which cancels through the
gesture, so a custom `onCancel` is still asked. A lane is keyed by its row's fold, which outlives its index, and a key's
part follows an owner's copies of its tracks by place.

Stage 4 as measured: on teitou, 15 rounds in processes of their own, jsdom, nothing painted
(`scripts/bench-control-drags.mjs`, raw runs beside it). The panel is 200 controls alike but for what runs their drag.

| Measure | Before, or `useEditDrag` | Same again | After, or `useControlDrags` | Limit |
|---|---|---|---|---|
| Script per move, a core canvas drag | 0.1079 ms | 0.1084 ms | 0.1083 ms | noise: passes |
| Mount and unmount, 200 synthetic controls | 2.09 ms | 2.11 ms | 2.26 ms, +8% | 15%: passes |
| Mount and unmount, 200 `Slider`s, the driver added beside their own drag | 13.96 ms | 14.08 ms | 14.58 ms, +4% | 15%: passes |
| Heap per control at rest | 14.65 KB | 14.65 KB | 16.35 KB, +1.7 KB | 8 KB: passes |
| Heap per control once dragged | 21.08 KB | 21.08 KB | 23.95 KB, +2.9 KB | 8 KB: passes |
| Script per move, a synthetic control's drag | 0.0229 ms | 0.0228 ms | 0.0274 ms, +0.0046 ms | 0.01 ms more: passes |
| Script per move, an idle hover over a core canvas | 0.3463 ms | 0.3459 ms | 0.3505 ms, +1% | none set; over noise |

Every row with a limit passes. The driver adds about 5 µs to each move, against 55 µs for a real `Slider` move in a later run of
the same node (its repeat read 56 µs), so an estimated 9%. That was over the limit as first written, nothing past noise;
Mike restated it on 2026-12-16 as 0.01 ms a move. The hover's cost is the resolve that asks whether a press there would start an ongoing
action, whose cursor then shows. A dispatcher kept after a drag held 23 KB a control more (one local run), which is why
it is let go.

`describeEditProtocol` runs against a control on `useControlDrags` and `editRun`, opening each way. Three existing
dispatcher tests pinned the refusal of an ongoing `pointerDown` action and were replaced; every other one passes unchanged.

Stage 5 as measured: the slider, the band editor's range ends, `ResizeHandle`, the gradient and mesh handles, the curve
editor's layers and the timeline's keys run on `useControlDrags`, and `useEditDrag` is gone. The non-test sources under
`ui` and `routing` gained 692 lines and lost 585. On msb-uai, 5 rounds in processes of their own, the batch the stage
started from against the branch (`scripts/bench-control-drags.mjs`, raw runs beside it):

| Measure | Before | Same again | After | Limit |
|---|---|---|---|---|
| Script per move, one `Slider` drag | 0.0773 ms | 0.0768 ms | 0.0844 ms, +0.0071 ms | 0.01 ms more: passes |
| Script per move, a 200-key `Timeline` key drag | 13.54 ms | 13.46 ms | 13.52 ms | 0.01 ms more: within noise, which is 0.08 ms |
| Script per move, a core canvas drag | 0.1465 ms | 0.1465 ms | 0.1465 ms | noise: passes |
| Mount and unmount, 200 `Slider`s | 15.98 ms | 16.26 ms | 16.23 ms, +1.6% | 15%: passes |
| Heap per `Slider` at rest | 79.86 KB | 79.87 KB | 77.37 KB, −2.5 KB | 8 KB more: passes |
| Heap per `Slider` once dragged | 84.26 KB | 84.27 KB | 81.57 KB, −2.7 KB | 8 KB more: passes |

A timeline's move is its 200 keys rendering again, so the driver's few microseconds there sit under the run's own noise.

The four controls with no run of their own got one on 2026-12-16. `ColorField` (57 cases) and `useActionEdit` (88, run by a
`Slider`, an `InlineRange`, a `ColorField` and a `UnitField`) passed as they were. The number row failed 14 of its first 82: its readout
ended typing without a word when held, unmounted or left back at its start; a key step landed on a track pressed but not yet
moved; an arrow stepped a native range under its drag; and a field with no value was sent its track's start at a cancel.
`MeshEditor` failed 4 of 50: a corner removed mid-drag wrote its patch back, and the blend space stepped under a pressed track.
On teitou, a number row's move took 0.2394 ms after the fixes against 0.2400 and 0.2365 before (15 rounds), and a mesh
editor's 0.6577 ms against 0.6687 and 0.6527 (5 rounds), within the 0.01 ms limit.

Stage 6 as measured, its first part: `ToolbarDock`'s bars, `SpanStrip`'s seek, and prefs-editor's palette and ghost sample run on
`useControlDrags`. The non-test sources under `ui`, `routing` and `prefs-editor` gained 254 lines and lost 193. It found one live bug in
the driver: a `'travel'` drag whose release the page never saw, short of the threshold, committed wherever the pointer came back. On
msb-uai, 15 rounds for the strip and the dock and 5 for the rest, in processes of their own, the batch the stage started
from against the branch (`scripts/bench-control-drags.mjs`, raw runs beside it):

| Measure | Before | Same again | After | Limit |
|---|---|---|---|---|
| Script per move, one `SpanStrip` seek | 0.0897 ms | 0.0900 ms | 0.0971 ms, +0.0074 ms | 0.01 ms more: passes, over noise |
| Mount and unmount, 200 `SpanStrip`s | 22.95 ms | 22.88 ms | 23.19 ms, +1.0% | 15%: passes |
| Heap per `SpanStrip` at rest | 44.29 KB | 44.29 KB | 46.60 KB, +2.3 KB | 8 KB more: passes |
| Heap per `SpanStrip` once dragged | 64.09 KB | 64.09 KB | 67.60 KB, +3.5 KB | 8 KB more: passes |
| Script per move, a bar of a 200-bar `ToolbarDock` | 0.0370 ms | 0.0372 ms | 0.0423 ms, +0.0054 ms | 0.01 ms more: passes, over noise |
| Mount and unmount, that dock | 23.97 ms | 24.12 ms | 23.93 ms | 15%: within noise |
| Script per move, one `Slider` drag | 0.0894 ms | 0.0893 ms | 0.0889 ms | 0.01 ms more: within noise |
| Mount and unmount, 200 `Slider`s | 16.43 ms | 16.93 ms | 16.49 ms | 15%: within noise |
| Script per move, a 200-key `Timeline` key drag | 13.58 ms | 13.52 ms | 13.52 ms | 0.01 ms more: within noise |
| Script per move, a core canvas drag | 0.1486 ms | 0.1466 ms | 0.1461 ms | noise: passes |

Both moved drags cost more a move than the run's own noise, and less than 0.01 ms, the limit for any control's
drag (Mike, 2026-12-16).

### What stage 6 added

The other seven drags needed three things `ControlDrag` did not have. The plan's "Public API: none" was wrong. All three only add:

| Added | For |
|---|---|
| `end`'s `why`: `'release'`, `'missed'`, `'click'`, `'escape'` or `'lost'` | `Tree`, `useReorderDragList` and `usePreviewDrag`, where a click picks the row. `TimeRuler` and `useRunScroll`, which only Escape puts back. `useFloatingPlacement`, `TimeRuler`, `Bar` and `useRunScroll`, which place no unseen release |
| `useControlDrags` answers `start(press, drags?)` | `useReorderDragList`'s `rowProps` and `useFloatingPlacement`'s `startDrag`, public handlers a caller puts where it likes. `Tree`'s rows and the preview use it too, so what a row holds can still stop a press from reaching it |
| `phase: 'capture'` | `Bar`, whose Cmd-drag moves a unit from a control that has a drag of its own |

A drag started from a handler or heard in the capture phase keeps its pointer though something inside opens a session for it, and is
taken on a nested surface too. A press taken in the capture phase is marked, and every dispatcher inside leaves it.

`useReorderDragList` and `useRunScroll` open on `'press'` and keep a threshold of their own: the list's is its caller's, infinite for a
locked row, and the run's is travel along the run. `TimeRuler` reports seeks, so it takes the driver alone, as `SpanStrip` does. A page
strip that cannot reorder used a list drag that never started to hear its presses; it reads the tab's click now, or that drag would
have taken the press from the run it scrolls.

Each drag's endings were pinned in an `*.endings.test.tsx` that passed on the code before the move. Five things failed there first:

- `Bar`'s reorder dropped its release point, and so did a run's scroll.
- A Cmd-drag in a `Bar` over a control with a drag of its own moved both.
- A control dragged inside a list's row, a floating box or a scrolling run moved the row, the box or the run as well.
- A scroll begun on a page strip's lit tab also counted as a press on it.

Stage 6 as measured, the rest: the non-test sources under `ui`, `routing` and `prefs-editor` gained 665 lines and lost 538. On teitou, 15
rounds in processes of their own, Node 24, the batch this part started from against the branch (raw runs beside the script):

| Measure | Before | Same again | After | Limit |
|---|---|---|---|---|
| Script per move, a `useReorderDragList` row | 0.0220 ms | 0.0218 ms | 0.0269 ms, +0.0048 ms | 0.01 ms more: passes, over noise |
| Script per move, a `Bar` reorder | 0.0085 ms | 0.0085 ms | 0.0106 ms, +0.0021 ms | 0.01 ms more: passes, over noise |
| Script per move, a run scroll | 0.0576 ms | 0.0568 ms | 0.0617 ms, +0.0041 ms | 0.01 ms more: passes, over noise |
| Mount and unmount, 200 lists of four rows | 2.27 ms | 2.33 ms | 2.37 ms, +4.1% | 15%: passes |
| Mount and unmount, 200 bars of four cells | 19.90 ms | 19.98 ms | 20.44 ms, +2.7% | 15%: passes |
| Mount and unmount, 200 scrolling runs | 6.19 ms | 6.19 ms | 6.59 ms, +6.6% | 15%: passes |
| Heap per list, at rest and once dragged | 14.18, 24.33 KB | 14.18, 24.33 KB | 15.56, 27.17 KB, +1.4 and +2.8 KB | 8 KB more: passes |
| Heap per bar, at rest and once dragged | 66.19, 77.59 KB | 66.20, 77.64 KB | 68.49, 80.36 KB, +2.3 and +2.8 KB | 8 KB more: passes |
| Heap per run, at rest and once dragged | 36.51, 51.61 KB | 36.51, 51.61 KB | 40.04, 55.98 KB, +3.5 and +4.4 KB | 8 KB more: passes |
| Script per move, one `Slider` drag | 0.0592 ms | 0.0596 ms | 0.0594 ms | 0.01 ms more: within noise |
| Script per move, one `SpanStrip` seek | 0.0726 ms | 0.0728 ms | 0.0730 ms | 0.01 ms more: within noise |
| Script per move, a bar of a 200-bar `ToolbarDock` | 0.0341 ms | 0.0343 ms | 0.0338 ms | 0.01 ms more: within noise |
| Mount and unmount, 200 `Slider`s | 13.47 ms | 13.45 ms | 13.66 ms, +1.4% | 15%: within noise |
| Mount and unmount, 200 `SpanStrip`s | 17.41 ms | 17.32 ms | 17.45 ms | 15%: within noise |
| Mount and unmount, that dock | 20.20 ms | 20.63 ms | 20.60 ms | 15%: within noise |
| Heap per `Slider`, and per `SpanStrip`, at rest | 78.90, 46.59 KB | 78.89, 46.58 KB | 79.77, 47.38 KB, +0.9 and +0.8 KB | 8 KB more: passes |
| Script per move, a core canvas drag | 0.1142 ms | 0.1147 ms | 0.1150 ms | noise: passes |

Stage 7 as measured: a HUD window, a lens's zoom track and its pin each hold an `Edit`, and `LensZoom` ends its undo step at
`onChange` or `onCancel`. The non-test sources under `hud` and `labkit` gained 282 lines and lost 127. `describeEditProtocol`
runs against `LensZoom`, its scene's factor and undo history read as the three callbacks: 14 of the 28 cases failed on the code
before the stage, every cancel leaving an undo step. A HUD drag tells its owner each value and nothing of how it ended, so
`describeHudEdits` (`packages/hud/src/hudEdits.fixture.tsx`) runs the table's rows through a canvas's dispatcher instead,
against a window moved and resized, the zoom, and the pin dragged by its dock and by its target: 24 of 70 cases failed before. It
found one live bug: a zoom drag whose pointer went 32 px past the ring stopped, and went back to its start at the release.

`LensZoom`'s listeners did two jobs, and the plan named one. They also handed the keys back after a press that moved nothing, of
which the slider tells nothing, so an uncaptured `openPointerSession` hears the press end. `useMarkGesture` and
`useWriteGestures` needed no change: a settled draft already ends its gesture, and no control that uses the first sends drafts.

On studio, 15 rounds in processes of their own, the batch the stage started from against the branch
(`scripts/bench-control-drags.mjs`, arm `Hud`, raw runs beside it):

| Measure | Before | Same again | After | Limit |
|---|---|---|---|---|
| Script per move, a HUD window's drag | 0.0976 ms | 0.0978 ms | 0.0982 ms, +0.0006 ms | 0.01 ms more: within noise, quartiles 0.002 ms apart |
| Script per move, a lens zoom's drag | 0.2370 ms | 0.2369 ms | 0.2373 ms, +0.0003 ms | 0.01 ms more: within noise |

### Order with the other specs

`useBandDraft`, `LensZoom` and `ScaleSlider` also appear in stage 6 of `2026-12-15-ownership-tokens-design.md`, which
gives them `onPointerEnd` so that another pointer's release no longer ends their press. That is a small fix and can land
first. Whichever stage here moves one of them onto an edit then removes its `onPointerEnd` call.

## How it is proven

**A property test of `createControlEdits`** against a small model: random runs of begin, input, draft, commit, cancel,
hold, owner change, target removal and outside writes, with callers that echo, round, ignore or decline. It checks:

1. Once anything is input, exactly one of `onChange` and `onCancel` fires, and nothing fires after it.
2. `onChange` never carries a value equal to the start.
3. If the target still exists when `onCancel` fires after a preview, the last `onInput` held the exact starting part.
4. A change made outside the edit's part is in every later value sent.
5. `begin` answers null while an edit is open, and the open edit is unaffected.

**A conformance suite, `describeEditProtocol`**, runs the endings table against each control, with one caller that
echoes `onInput` and one that passes only `onChange`. A control is migrated when it passes, and its own tests for those
endings are then removed. Escape inside a same-origin iframe, the native range and focus after a press are browser
tests.

**For the dispatcher change**: an ongoing `pointerDown` action starts at the press, hears every move, ends once, makes
no click and no `drag`, and survives a second finger. The existing dispatcher and recognizer tests pass unchanged.

**Benchmark, before and after stages 4 and 5**, on one fleet node (`--kind bench`), with raw runs kept:

| Measure | Stop if |
|---|---|
| Mounting and unmounting a panel of 200 sliders | over 15% slower |
| Memory held per mounted slider | over 8 KB more |
| Script time per move, any control's drag | over 0.01 ms slower (Mike, 2026-12-16; it was the run-to-run noise) |
| Script time per move, a core canvas drag | slower by more than the run-to-run noise |

The 15% and 8 KB are limits I chose, not measurements. The risk is one dispatcher per control. If mounting fails, the
next design to try is one dispatcher per panel, and stage 5 waits for it. Stages 1 to 3 do not depend on the result.

## Rulings

Mike answered yes to every question here on 2026-12-15, so each recommendation below is the decision.

1. **Should a canceled `ResizeHandle` drag put the pane back?** Today switching windows mid-drag keeps and saves the
   new size, and Escape reports the old size through `onChange`. **Recommend yes**: every cancel restores the size and
   calls a new `onCancel`, as every other control does.
2. **Can two fingers stop dragging two things at once in one control?** Today they can move both ends of a gradient,
   or keys on two Timeline lanes. **Recommend yes**: the second finger is ignored. One edit is then one thing, and two
   fingers stay free to mean a pinch.
3. **When a whole Timeline unmounts mid-drag, should the key go back?** Today the preview stays and nothing is
   reported (ruled 2026-11-26, a fixer's call). **Recommend yes**, as for every other control. The risk is a consumer
   that swaps its tracks and unmounts the Timeline in the same render: it would be sent the old list.
