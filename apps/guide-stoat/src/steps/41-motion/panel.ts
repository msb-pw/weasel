import { useRef, useState } from 'react';
import { createElementTarget, type Animator, type Target } from '@weasel-js/animator';

/** How long the panel takes to open or shut, in ms of the animator's time. */
const PANEL_MS = 320;

/** The panel's drawer: whether it is meant to be open, a ref for its element, and the toggle that eases it there. */
export interface Panel {
  open: boolean;
  ref: (element: HTMLElement | null) => void;
  toggle(): void;
}

/**
 * The drawer's openness as a target, 0 shut and 1 open, shown on the element as `--motion-open`, which its stylesheet
 * multiplies into a width. Each toggle tweens it to the other end with no `cancelKey`, so a toggle made mid-flight
 * adds to the tween still running and bends it rather than cutting it off.
 */
export function usePanel(animator: Animator): Panel {
  const [open, setOpen] = useState(false);
  // Made once the element exists, and kept: the target holds its own value, so it outlives every render.
  const target = useRef<Target<number> | null>(null);
  // --8<-- [start:panel-ref]
  const ref = (element: HTMLElement | null) => {
    if (!element || target.current) return;
    target.current = createElementTarget({ element, value: 0, style: (v: number) => ({ '--motion-open': v }) });
  };
  // --8<-- [end:panel-ref]
  // --8<-- [start:toggle-panel]
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (target.current) {
      animator.tween({ target: target.current, to: next ? 1 : 0, ms: PANEL_MS, easing: 'easeInOutCubic' });
    }
  };
  // --8<-- [end:toggle-panel]
  return { open, ref, toggle };
}
