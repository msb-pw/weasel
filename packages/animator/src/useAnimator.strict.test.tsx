import { StrictMode, useEffect, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { linear } from '@weasel-js/geom';
import { useAnimator } from './useAnimator';
import { createTarget } from './target';

/** A number the test owns, with every value written to it. */
function box(start: number) {
  const b = { committed: start, writes: [] as number[] };
  const target = createTarget<number>({ get: () => b.committed, set: (v) => { b.committed = v; b.writes.push(v); } });
  return { b, target };
}

/** Mounts a component that tweens `target` from 50 to 100 in an effect, as a page's entrance would. */
function mount(wrap: (node: ReactNode) => ReactNode) {
  const { b, target } = box(0);
  function Entrance() {
    const animator = useAnimator({ requestFrame: () => 1, cancelFrame: () => {}, now: () => 0 });
    useEffect(() => { animator.tween({ target, from: 50, to: 100, ms: 1000, easing: linear }); }, [animator]);
    return null;
  }
  render(<>{wrap(<Entrance />)}</>);
  return b;
}

describe("useAnimator under React's Strict Mode", () => {
  it('leaves the document as a single mount does when an effect starts a tween', () => {
    const once = mount((node) => node);
    const strict = mount((node) => <StrictMode>{node}</StrictMode>);
    expect(once.writes).toEqual([100]);
    expect(strict.committed).toBe(once.committed);
    expect(strict.writes.every((v) => v === 100)).toBe(true);
  });
});
