import { describe, it, expect, vi } from 'vitest';
import type { PointerContextValue } from '@weasel-js/routing/react';
import { createPointerFollower } from './pointerFollower';

/** A pointer store whose `move` calls its subscribers. */
function store() {
  const subs = new Set<() => void>();
  const value = {
    get: () => null,
    subscribe: (fn: () => void) => { subs.add(fn); return () => { subs.delete(fn); }; },
  } as unknown as PointerContextValue;
  return { value, move: () => { for (const fn of subs) fn(); } };
}

describe('createPointerFollower', () => {
  it('lets go of the store it followed when the next deps carry no pointer', () => {
    const onMove = vi.fn();
    const follower = createPointerFollower(onMove);
    const old = store();
    follower.follow(old.value);
    follower.follow(undefined);
    expect(follower.pointer()).toBeNull();
    old.move();
    expect(onMove).not.toHaveBeenCalled();
  });

  it('follows the modifiers with the pointer, and swaps to another source of them', () => {
    const onMove = vi.fn();
    const follower = createPointerFollower(onMove);
    const at = store(), keys = store(), other = store();
    follower.follow(at.value, keys.value as never);
    keys.move();
    at.move();
    expect(onMove).toHaveBeenCalledTimes(2);
    follower.follow(at.value, other.value as never);
    expect(follower.held()).toBe(other.value);
    keys.move();
    expect(onMove).toHaveBeenCalledTimes(2);
    follower.unfollow();
    other.move();
    expect(follower.held()).toBeNull();
    expect(onMove).toHaveBeenCalledTimes(2);
  });
});
