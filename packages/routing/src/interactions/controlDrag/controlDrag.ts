/**
 * A control's pointer drag as an action: it follows one pointer from the press that begins it. Its points are client
 * pixels, because what it drags is a DOM control; an edit it drives has no dimension of its own.
 */
import { ANY_MODS, isElement, pastDragThreshold, pressedElementOf } from '@weasel-js/gestures';
import type { Action } from '../actions/action';
import type { InvocationCtx } from '../actions/invoker';

interface Point { x: number; y: number }

/** The press a {@link ControlDrag} begins from. */
export interface ControlPress {
  /** The element pressed, from the event itself rather than a hit test. */
  element: Element;
  /** In client pixels. */
  at: { x: number; y: number };
  /** The press's own event, to focus a thumb or prevent the default. */
  event: PointerEvent;
}

/** Where a {@link ControlDragRun} was released. */
export interface ControlRelease {
  at: { x: number; y: number };
  /** Whether the pointer has moved since the run last heard where it was: its last `move`, or with none, the press. */
  moved: boolean;
  ctx: InvocationCtx;
}

/**
 * What ended a {@link ControlDragRun}: `'release'`, a release the page saw; `'missed'`, one it did not, read off a later
 * move, so where the pointer was let go is unknown; `'click'`, a release short of the threshold a drag `opens` on
 * `'travel'` past; `'escape'`; or `'lost'`, every other cancel: the browser's, a window blur, an unmount, a new press of
 * the same pointer, or the run's own `live`.
 */
export type ControlDragEnd = 'release' | 'missed' | 'click' | 'escape' | 'lost';

/** One drag, from the press that began it. */
export interface ControlDragRun {
  /** The pointer is at `at`, in client pixels. Not called before the pointer first leaves the press's point. */
  move(at: { x: number; y: number }, ctx: InvocationCtx): void;
  /** The drag is over, called once. A commit carries where it was released. A drag that `opens` on `'travel'` and was
   *  released short of it was a click, and is canceled, as is one short of it whose release the page never saw. `why` tells
   *  apart the endings `how` does not. */
  end(how: 'commit' | 'cancel', release: ControlRelease | undefined, why: ControlDragEnd): void;
  /** Asked after each render; false cancels: its row was folded away, its mode changed. */
  live?(): boolean;
}

/** A drag a control offers, for `useControlDrags`. */
export interface ControlDrag {
  /** Names the action it runs as; no two of a root's share one. */
  id: string;
  label: string;
  /** When the run hears its first move: `'press'` at any travel, `'travel'` once the pointer passes the drag threshold
   *  (`gestures.dragPx`), leaving a click a click. Both begin, and own the pointer, at the press. A `'press'` drag
   *  captures the pointer at once where the root itself is pressed, and never for a press on something inside it, which
   *  keeps its own click and cursor; a `'travel'` one captures it past the threshold. */
  opens: 'press' | 'travel';
  /** `'capture'` hears the press on its way down to what was pressed, ahead of every drag inside the root, and one that
   *  begins there keeps it from them. The element pressed still hears the press itself, and its click if no drag comes of
   *  it. Default: the press is heard on its way back up, after what is inside the root. */
  phase?: 'capture';
  /** Begins a run, or with null leaves the press to the next drag, and past the last one to whatever is around the root. */
  begin(press: ControlPress, ctx: InvocationCtx): ControlDragRun | null;
}

/** What a {@link controlDragAction} asks of the input that drives it. */
export interface ControlDragHost {
  /** The event being dispatched as a press. */
  press(): PointerEvent | null;
  /** The drag threshold, in CSS pixels, or undefined for the default. */
  dragPx(): number | undefined;
  /** A run began on this pointer. */
  began(pointerId: number, run: ControlDragRun, opens: ControlDrag['opens']): void;
  /** That pointer's run is about to end. */
  ended(pointerId: number): void;
  /** What the pointer's session says ended it, where that is more than a release or a cancel. */
  endedBy(pointerId: number): 'missed' | 'escape' | null;
}

const samePoint = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;
const pointOf = (ctx: InvocationCtx): Point => ctx.screen ?? ctx.world;

/** `drag` as an ongoing action bound to the press, under any modifiers. */
export function controlDragAction(drag: ControlDrag, host: ControlDragHost): Action {
  return {
    id: drag.id,
    label: drag.label,
    defaultBinding: { kind: 'pointerDown', mods: ANY_MODS },
    invoker: {
      timing: 'ongoing',
      start(ctx) {
        const event = host.press();
        const element = event && pressedElementOf(event);
        if (!event || !isElement(element)) return {};
        const from = { x: event.clientX, y: event.clientY };
        const run = drag.begin({ element, at: from, event }, ctx);
        if (!run) return {};
        const { pointerId } = event;
        host.began(pointerId, run, drag.opens);
        let open = drag.opens === 'press';
        let left = false;
        let last: Point = from;
        const reaches = (to: Point): boolean => {
          open ||= pastDragThreshold({ clientX: from.x, clientY: from.y }, { clientX: to.x, clientY: to.y }, host.dragPx());
          return open;
        };
        return {
          kind: drag.id,
          onMove(move) {
            const to = pointOf(move);
            // A modifier pressed over a pointer that has not moved, or a browser's own repeat of the press.
            left ||= !samePoint(to, from);
            if (!left || !reaches(to)) return;
            last = to;
            run.move(to, move);
          },
          onEnd(end, how) {
            const by = host.endedBy(pointerId);
            host.ended(pointerId);
            const to = pointOf(end);
            // Short of the threshold an unseen release starts nothing, however far off the pointer comes back.
            if (how === 'cancel') run.end('cancel', undefined, by === 'escape' ? by : 'lost');
            else if (by === 'missed' ? open : reaches(to)) run.end('commit', { at: to, moved: !samePoint(to, last), ctx: end }, by ?? 'release');
            else run.end('cancel', undefined, by ?? 'click');
          },
        };
      },
    },
  };
}
