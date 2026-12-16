import { useCallback, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import type { ModifierState } from '@weasel-js/routing';
import { useLatest } from '@weasel-js/react';
import type { Edit } from '@weasel-js/ui-input';
import { useEditDrag } from '../../useEditDrag';
import type { LayerEntry } from './layerHost';
import { NO_MODIFIERS, readModifiers } from './layerCtx';
import type { LayerCtx, LayerGesture, ModelPoint } from './layerTypes';

/** What the gesture runner reads from the editor around it. */
export interface LayerGestureHost {
  /** A pointer event's position in model space, or null while the plot is not mounted. */
  toModel(e: PointerEvent): ModelPoint | null;
  ctxFor(modifiers: ModifierState): LayerCtx;
}

/**
 * Runs the one layer gesture a press may start: each move takes the state its edit has reached to the gesture, and
 * what the gesture returns back to the edit. Escape cancels.
 */
export function useLayerGesture(host: LayerGestureHost) {
  const hostRef = useLatest(host);
  const pointer = useEditDrag();
  const running = useRef<{ entry: LayerEntry; cancel(): void } | null>(null);
  const [activeEntry, setActiveEntry] = useState<LayerEntry | null>(null);

  // No pointer capture: consumers render their own SVG chrome into the plot
  // through `children`, and capture would retarget pointerup away from it.
  /** Start `gesture` on `entry` from the press `down`, driving `edit`, which holds what the press itself changed. */
  const start = useCallback((
    entry: LayerEntry, down: ReactPointerEvent<SVGSVGElement>, gesture: LayerGesture<unknown>, edit: Edit<unknown>,
  ) => {
    const restore = (): unknown => gesture.onCancel?.(edit.now(), hostRef.current.ctxFor(NO_MODIFIERS));
    const place = (ev: PointerEvent): unknown => {
      const model = hostRef.current.toModel(ev);
      if (!model) return undefined;
      const current = edit.now();
      const next = gesture.onMove(current, model, ev, hostRef.current.ctxFor(readModifiers(ev)));
      return next === current ? undefined : next;
    };
    const own = { entry, cancel: () => edit.cancel(restore()) };
    running.current = own;
    setActiveEntry(entry);
    pointer.start(down.currentTarget, down, edit, place, {
      released: (ev, moved) => {
        const at = (moved ? place(ev) : undefined) ?? edit.now();
        return gesture.onCommit ? gesture.onCommit(at, hostRef.current.ctxFor(readModifiers(ev))) : at;
      },
      restore,
      onOver: () => {
        if (running.current !== own) return;
        running.current = null;
        setActiveEntry(null);
      },
      capture: false,
    });
  }, [hostRef, pointer]);

  const busy = useCallback(() => running.current !== null, []);
  /** Cancel the gesture in flight, if any, restoring its layer; with `entry`, only one that runs there, for a layer
   *  leaving the editor mid-drag. */
  const cancel = useCallback((entry?: LayerEntry) => {
    const now = running.current;
    if (!now || (entry && now.entry !== entry)) return;
    running.current = null;
    setActiveEntry(null);
    now.cancel();
  }, []);

  return { start, busy, cancel, activeEntry };
}
