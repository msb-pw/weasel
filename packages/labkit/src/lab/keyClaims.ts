import { createEmitter, createHolds, type Holds } from '@weasel-js/registry';
import { useSyncExternalStore } from 'react';

/** What the parts of a lab claim a set of its key actions with, and the claims standing now. */
export interface KeyClaims<T> {
  readonly all: Pick<Holds<T>, 'has' | 'keys' | 'size'>;
  /** Stand `claim` until the returned function is called. A value claimed twice stands until both are released. */
  claim: (claim: T) => () => void;
  subscribe: (listener: () => void) => () => void;
}

export function createKeyClaims<T>(): KeyClaims<T> {
  const changes = createEmitter();
  const all = createHolds<T>(() => {
    changes.emit();
    return () => changes.emit();
  });
  return { all, claim: all.hold, subscribe: changes.subscribe };
}

/** Whether anything claims `claims` now: its actions are registered only then, so a lab lists no keys nothing answers. */
export function useClaimed<T>(claims: KeyClaims<T>): boolean {
  const claimed = () => claims.all.size > 0;
  return useSyncExternalStore(claims.subscribe, claimed, claimed);
}
