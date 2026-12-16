import { useCallback, useLayoutEffect, useRef } from 'react';
import { useLatest } from '@weasel-js/react';
import { openPointerSession, type PointerSession } from '@weasel-js/routing';
import type { ControlEdits, Edit } from '@weasel-js/ui-input';
import { useAttachRef } from '../../useAttachRef';
import { useControlEdits } from '../../useControlEdits';

/**
 * A range's edit callbacks, `docs/conventions.md` ("Edit callbacks") under value names, since `onInput`,
 * `onChange` and `onCancel` are the native element's own events: `onValueInput` previews each move,
 * `onValueChange` commits once per drag or key step, and `onValueCancel` follows Escape mid-drag, a canceled pointer,
 * the window losing focus, an unmount, or a drag that previewed and came back to where it began.
 */
export interface RangeEditProps {
  onValueInput?: (next: number) => void;
  onValueChange?: (next: number) => void;
  onValueCancel?: () => void;
}

/**
 * The edit protocol over a native range. The value to draw, and a ref callback for the input. `thumb` is where the
 * native thumb draws a value, so an edit that ends where the thumb began cancels rather than commits.
 *
 * A native range fires `input` through a drag and `change` once at its end (once per key step from the keyboard),
 * and React's `onChange` sees only the first, so both are read off listeners of the element's own.
 */
export function useRangeEdit(value: number, cb: RangeEditProps, refuses: boolean, thumb: (v: number) => number) {
  // A range given none of them is a plain native one, drawing `value` throughout.
  const reports = cb.onValueInput !== undefined || cb.onValueChange !== undefined || cb.onValueCancel !== undefined;
  const { shown, edits } = useControlEdits<number>(
    value, { onInput: cb.onValueInput, onChange: cb.onValueChange, onCancel: cb.onValueCancel }, { refuses: refuses || !reports },
  );
  const thumbAt = useLatest(() => thumb(value));
  // The edit outlives the ref callback, which a new forwarded ref replaces on the same input mid-drag.
  const session = useRef<RangeSession | null>(null);
  const attach = useCallback((el: HTMLInputElement) => {
    if (session.current?.el === el) return session.current.listen();
    session.current?.end();
    session.current = createRangeSession(el, edits, () => thumbAt.current());
    return session.current.listen();
  }, [edits, thumbAt]);
  useLayoutEffect(() => () => session.current?.end(), []);
  return { shown, ref: useAttachRef(attach) };
}

interface RangeSession {
  el: HTMLInputElement;
  /** Puts the session's listeners on its input, and returns their removal. */
  listen: () => () => void;
  /** Cancels an open edit and lets go of the press. */
  end: () => void;
}

/** The open edit and the press of one input. `thumb` answers where the native thumb draws the value as it stands. */
function createRangeSession(el: HTMLInputElement, edits: ControlEdits<number>, thumb: () => number): RangeSession {
  // One closed under a press, by a hold, stays until the press is over, so the browser's later inputs open no other.
  let edit: Edit<number> | null = null;
  let last = 0;
  let press: PointerSession | null = null;
  // Whether the press was canceled with its button still down, so the browser drags on and nothing it sends counts.
  let dead = false;
  // Whether a release or a lost pointer just ended an edit, so the `change` a browser fires after it, with no input
  // between, is that drag's echo and not an edit of its own, whatever value the input holds by then.
  let released = false;

  const commit = (): void => {
    edit?.commit(last);
    edit = null;
  };
  const onInput = (): void => {
    released = false;
    if (dead) return;
    if (edit?.open === false && press === null) edit = null;
    edit ??= edits.begin(undefined, { drawn: thumb() });
    last = Number(el.value);
    edit?.input(last);
  };
  const onChange = (): void => {
    if (dead) return;
    if (edit === null) {
      const echo = released;
      released = false;
      if (echo || Number(el.value) === thumb()) return;
      onInput();
    } else if (!edit.open && press !== null) return;
    commit();
  };

  /** The press is over: at its release, where `kept`, or lost. */
  const letGo = (kept: boolean): void => {
    press = null;
    released = edit !== null || dead;
    dead = false;
    if (kept) commit();
    else edit?.cancel();
    edit = null;
  };
  const onPress = (ev: PointerEvent): void => {
    // A second pointer leaves the first in charge.
    if (press !== null) return;
    // Uncaptured, as the browser runs the drag and holds the pointer itself.
    press = openPointerSession(el, ev, {
      onEnd: () => letGo(true),
      onCancel: (reason) => {
        letGo(false);
        if (reason !== 'escape' && reason !== 'blur') return;
        // Its release is what makes the range live again.
        dead = true;
        press = openPointerSession(el, ev, { onEnd: () => letGo(false), onCancel: () => letGo(false) }, { capture: false, escape: false, blur: false });
      },
    }, { capture: false });
  };
  // Capture taken elsewhere ends the browser's drag, though the input stays in the document.
  const onLost = (ev: PointerEvent): void => {
    if (press?.pointerId === ev.pointerId) press.cancel();
  };
  // A blur through a pointer drag (focus moved by a script) leaves the drag to end at its release.
  const onBlur = (): void => {
    if (press === null) commit();
  };
  const listeners = { input: onInput, change: onChange, pointerdown: onPress, lostpointercapture: onLost, blur: onBlur } as const;
  const listen = () => {
    for (const [type, fn] of Object.entries(listeners)) el.addEventListener(type, fn as EventListener);
    return () => {
      for (const [type, fn] of Object.entries(listeners)) el.removeEventListener(type, fn as EventListener);
    };
  };
  const end = (): void => {
    press?.cancel();
    edit?.cancel();
    edit = null;
  };
  return { el, listen, end };
}
