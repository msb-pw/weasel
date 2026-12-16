import { useState } from 'react';
import { createTarget, type Animator } from '@weasel-js/animator';
import type { SpringPresetName } from '@weasel-js/geom';

/** The key every spring on the readout holds: a new one interrupts the last, and Stop cancels whichever runs. */
const READOUT_KEY = 'readout';

/** A number moved by a spring: the value it is committed to, the value on screen, and the calls that move it. */
export interface Readout {
  committed: number;
  shown: number;
  /** Springs the value toward `to`, from where it stands and at the speed it has. */
  set(to: number): void;
  /** Stops it where it stands. */
  stop(): void;
}

/**
 * A readout whose value is a target the example owns. `set` writes the committed value, as each animation's
 * destination is written the moment it starts and where a canceled one stopped; `show` hands over the value to draw,
 * once a frame while anything moves it.
 */
// --8<-- [start:use-readout]
export function useReadout(animator: Animator, start: number, preset: SpringPresetName): Readout {
  const [committed, setCommitted] = useState(start);
  const [shown, setShown] = useState(start);
  const [target] = useState(() => {
    let value = start;
    return createTarget<number>({
      get: () => value,
      set: (next) => {
        value = next;
        setCommitted(next);
      },
      show: setShown,
    });
  });
  return {
    committed,
    shown,
    set: (to) => {
      animator.spring({ target, to, preset, cancelKey: READOUT_KEY });
    },
    stop: () => animator.cancelKey(READOUT_KEY),
  };
}
// --8<-- [end:use-readout]
