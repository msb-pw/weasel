import { useLayoutEffect, useMemo, useRef, type PointerEvent as ReactPointerEvent } from 'react';
import { openPointerSession, type PointerSession } from '@weasel-js/routing';
import type { Edit } from '@weasel-js/ui-input';

/** Options for {@link EditDrag.start}. */
export interface EditDragOptions<P> {
  /** Where the press itself put the part, previewed at once. A press that moves nothing leaves it out. */
  pressed?: P;
  /** What a release at `ev` commits, where it means something a move there does not, such as a drop off the track.
   *  `moved` says the pointer has moved since it was last placed. Undefined commits what `place` answers. */
  released?: (ev: PointerEvent, moved: boolean) => P | undefined;
  /** What a cancel puts back, where it is not what the edit began from. */
  restore?: () => P | undefined;
  /** The drag is over, however it ended, and its edit is about to end if it has not. */
  onOver?: () => void;
  /** As `openPointerSession`'s. Default true. */
  capture?: boolean;
}

/** What {@link useEditDrag} gives a control. */
export interface EditDrag {
  /** Follows the pointer that pressed `origin`, driving `edit` with what `place` answers for each point. An undefined
   *  answer places nothing there. */
  start<P>(
    origin: Element, down: ReactPointerEvent, edit: Edit<P>, place: (ev: PointerEvent) => P | undefined,
    opts?: EditDragOptions<P>,
  ): void;
}

/**
 * A control's pointer drag, driving an edit from its `useControlEdits`, called above this. The release point is placed
 * before the commit, but only where the pointer has moved since it was last placed, the press included: a press released
 * where it landed changes nothing, whatever `place` would round that point to. An edit that ends on its own takes the
 * rest of the drag with it.
 */
export function useEditDrag(): EditDrag {
  const running = useRef<{ session: PointerSession; edit: Edit<never> } | null>(null);
  useLayoutEffect(() => {
    if (running.current?.edit.open === false) running.current.session.cancel();
  });
  useLayoutEffect(() => () => running.current?.session.cancel(), []);
  return useMemo(() => ({
    start(origin, down, edit, place, opts = {}) {
      let last = opts.pressed === undefined ? null : { at: opts.pressed };
      let point = { x: down.clientX, y: down.clientY };
      const over = (): void => {
        running.current = null;
        opts.onOver?.();
      };
      const session = openPointerSession(origin, down, {
        onMove: (ev) => {
          point = { x: ev.clientX, y: ev.clientY };
          const at = place(ev);
          if (at === undefined) return;
          last = { at };
          edit.input(at);
        },
        onEnd: (ev) => {
          over();
          const moved = ev.clientX !== point.x || ev.clientY !== point.y;
          let at = edit.open ? opts.released?.(ev, moved) : undefined;
          if (at === undefined && moved) at = place(ev);
          if (at !== undefined) edit.commit(at);
          else if (last) edit.commit(last.at);
          else edit.commit();
        },
        onCancel: () => {
          over();
          edit.cancel(edit.open ? opts.restore?.() : undefined);
        },
      }, { capture: opts.capture });
      running.current = { session, edit: edit as unknown as Edit<never> };
      if (last) edit.input(last.at);
    },
  }), []);
}
