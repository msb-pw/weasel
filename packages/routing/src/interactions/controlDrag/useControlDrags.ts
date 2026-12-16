import { useEffect, useLayoutEffect, useState, type RefObject } from 'react';
import { useKitSettings, useLatest } from '@weasel-js/react';
import type { ControlDrag } from './controlDrag';
import { createControlDragInput } from './controlDragInput';

/**
 * The pointer drags a control takes on `root`, as actions on a dispatcher of its own that hears presses and nothing
 * else, with no provider above. Each primary press is offered to `drags` in order, under any modifiers, and the first
 * whose `begin` answers a run has the pointer until it ends: at the release, or canceled by Escape, a lost pointer, a
 * window blur, an unmount, or the run's own `live`. A press none of them takes is left alone, its click and the drags
 * of whatever is around `root` included.
 *
 * Call it below the hooks holding what its runs drive, so `live` is asked once they have taken in each render.
 */
export function useControlDrags(root: RefObject<HTMLElement | null>, drags: readonly ControlDrag[]): void {
  const latest = useLatest({ drags, kitSettings: useKitSettings() });
  const [input] = useState(() => createControlDragInput({
    drags: () => latest.current.drags,
    kitSettings: () => latest.current.kitSettings,
  }));
  // A layout effect, before a paint shows a drag over what it can no longer change.
  useLayoutEffect(() => { input.check(); });
  // Not a layout effect: a parent's ref is attached only after its children's have run.
  useEffect(() => { input.listenOn(root.current); });
  useLayoutEffect(() => () => { input.listenOn(null); }, [input]);
}
