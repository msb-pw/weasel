/** A tween bound for the compositor whose interpolator factory throws leaves what holds its key running. */
import { act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { linear } from '@weasel-js/geom';
import { element, setup } from './testing/fakeAnimate';

const noPath = () => { throw new Error('no path'); };

describe('a tween handed to the compositor whose interpolator factory throws', () => {
  it.each([
    ['no from, over a run on the compositor', 'auto', {}],
    ['a from, over a run on the compositor', 'auto', { from: { x: 0 } }],
    ['no from, over a tween on the main thread', 'off', {}],
  ] as const)('with %s, stops nothing', (_, prior, extra) => {
    const { animator, step, timeline } = setup();
    const e = element(timeline);
    act(() => { animator.tween({ target: e.target, to: { x: 100 }, ms: 1000, easing: linear, compositor: prior, cancelKey: 'k' }); });
    step(0);
    step(250);
    const [held] = animator.live();
    expect(() => animator.tween({
      target: e.target, to: { x: 50 }, ms: 1000, easing: linear, compositor: 'auto', cancelKey: 'k', interpolator: noPath, ...extra,
    })).toThrow('no path');
    expect(animator.live().map((a) => a.id)).toEqual([held!.id]);
    step(250);
    expect(e.target.read().x).toBeCloseTo(50, 6);
  });

  it('hands the factory where the interrupted run stands, once', () => {
    const { animator, step, timeline } = setup();
    const e = element(timeline);
    const run = (extra: object) => animator.tween({ target: e.target, to: { x: 100 }, ms: 1000, easing: linear, compositor: 'auto', cancelKey: 'k', ...extra });
    act(() => { run({}); });
    step(0);
    step(250);
    const froms: number[] = [];
    act(() => { run({ interpolator: (from: { x: number }) => { froms.push(from.x); return () => from; } }); });
    expect(froms).toHaveLength(1);
    expect(froms[0]).toBeCloseTo(25, 6);
  });
});
