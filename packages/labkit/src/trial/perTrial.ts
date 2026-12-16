import type { TrialInfo } from '../state/types';

/**
 * A value for each mounted trial, made by `make` the first time that trial asks: an element's ref that `render`
 * attaches and `annotations.targets` hands back, say. Made once beside an instrument, it answers both of those with
 * the same value and any other trial with its own, two labs over one stored lab included. What it holds for a trial
 * goes once nothing holds the trial.
 */
export function perTrial<T>(make: () => T): (trial: Pick<TrialInfo, 'mount'>) => T {
  const made = new WeakMap<object, { value: T }>();
  return ({ mount }) => {
    let held = made.get(mount);
    if (!held) {
      held = { value: make() };
      made.set(mount, held);
    }
    return held.value;
  };
}
