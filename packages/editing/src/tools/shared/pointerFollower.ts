import type { HeldModifiers } from '@weasel-js/core';
import type { PointerContextValue } from '@weasel-js/routing/react';

/** A tool's subscription to the `pointer` dep, and to `heldModifiers` where what
 *  trails depends on them, held only while it has something trailing to the pointer. */
export interface PointerFollower {
  /** The store being followed, or `null`. */
  pointer(): PointerContextValue | null;
  /** The modifiers being followed with it, or `null`. */
  held(): HeldModifiers | null;
  /** Start following `next`, and `held` with it; a no-op for what is already followed, and `unfollow` when there is no pointer. */
  follow(next: PointerContextValue | undefined, held?: HeldModifiers): void;
  unfollow(): void;
}

/** `onMove` runs after every change of the followed pointer, and of the modifiers followed with it. */
export function createPointerFollower(onMove: () => void): PointerFollower {
  let pointer: PointerContextValue | null = null;
  let held: HeldModifiers | null = null;
  let off: (() => void) | null = null;
  const unfollow = () => {
    off?.();
    off = null;
    pointer = null;
    held = null;
  };
  return {
    pointer: () => pointer,
    held: () => held,
    follow(next, keys) {
      if (next === pointer && (keys ?? null) === held) return;
      unfollow();
      if (!next) return;
      pointer = next;
      held = keys ?? null;
      const offs = [next.subscribe(onMove), keys?.subscribe(onMove)];
      off = () => { for (const end of offs) end?.(); };
    },
    unfollow,
  };
}
