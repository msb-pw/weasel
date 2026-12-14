import { useEffect, useSyncExternalStore } from 'react';
import type { AudioEngine } from '@weasel-js/audio';
import { useDepRegistry } from '@weasel-js/core';
import type { NewBooking } from './bookings';
import { bookClick } from './click';

const noSubscribe = () => () => {};

interface SnapClickProps {
  /** The engine, while sound is on. */
  engine: AudioEngine | null;
  /** Where each click booked is logged. */
  record: (booking: NewBooking) => void;
}

/**
 * Clicks each time a drag's snap takes hold, as a child of the canvas, where the canvas's deps are in scope. The
 * canvas's snap session writes the marks of what each frame's snap met to the `snapReadout` dep's store, and clears
 * them when nothing is met and when the drag ends. So the store going from no marks to some is a snap taking hold.
 */
// --8<-- [start:snap-click]
export function SnapClick({ engine, record }: SnapClickProps) {
  const deps = useDepRegistry();
  // The dep answers a new object on each read; the store inside it is the canvas's one store.
  const store = useSyncExternalStore(deps.subscribe ?? noSubscribe, () => deps.get('snapReadout')?.store ?? null);
  useEffect(() => {
    if (!store || !engine) return;
    let held = store.get().length > 0;
    return store.subscribe(() => {
      const met = store.get().length > 0;
      if (met && !held) record(bookClick(engine));
      held = met;
    });
  }, [store, engine, record]);
  return null;
}
// --8<-- [end:snap-click]
