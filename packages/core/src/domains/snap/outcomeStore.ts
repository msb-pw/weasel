import type { SnapMark } from './types';
import type { Point } from '@weasel-js/geom';
import { createEmitter } from '@weasel-js/registry';

/** The marks of the snap in flight, for the readout to draw, and whether a snap holds the gesture. */
export interface SnapOutcomeStore<P = Point> {
  get(): readonly SnapMark<P>[];
  set(marks: readonly SnapMark<P>[]): void;
  /** Whether a snap holds the gesture in flight, a target with no mark (a grid's) included: true from the frame one
   *  takes hold until the frame it lets go or the gesture ends. Only a snap session writes it, so marks another
   *  writer sets leave it as it is. */
  held(): boolean;
  setHeld(held: boolean): void;
  /** Called when the marks or `held` change. */
  subscribe(listener: () => void): () => void;
}

const NONE: readonly never[] = [];

/** An empty outcome store. Every `set` notifies, except clearing marks that are already empty; `setHeld` notifies
 *  when it changes `held`. */
export function createSnapOutcomeStore<P = Point>(): SnapOutcomeStore<P> {
  let marks: readonly SnapMark<P>[] = NONE;
  let holding = false;
  const changed = createEmitter();
  return {
    get: () => marks,
    set(next) {
      if (next.length === 0 && marks.length === 0) return;
      marks = next.length === 0 ? NONE : next;
      changed.emit();
    },
    held: () => holding,
    setHeld(next) {
      if (next === holding) return;
      holding = next;
      changed.emit();
    },
    subscribe: changed.subscribe,
  };
}
