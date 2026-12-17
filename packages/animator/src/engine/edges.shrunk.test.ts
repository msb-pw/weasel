/** Counterexamples `edges.pbt.test.ts` shrank to, kept as plain examples. */
import { describe, expect, it } from 'vitest';
import { createTarget } from '../target';
import { clocked } from '../pbt.fixture';

describe('animator edges, shrunk', () => {
  it('a tween turned backward at its start and paused before a frame stands at its start, and plays on from there', () => {
    const h = clocked();
    h.at(0);
    const seen: number[] = [];
    const a = h.animator.tween({ from: -10, to: 0, ms: 100, easing: 'linear', onTick: (v) => seen.push(v) });
    h.at(0);
    a.setTimeScale(-2);
    a.pause();
    h.at(10);
    a.setTimeScale(1);
    a.resume();
    h.at(60);
    h.at(110);
    expect(seen).toEqual([-10, -10, -5, 0]);
    expect(h.animator.isActive()).toBe(false);
  });

  it('a tween started while the animator is paused playing backward plays once it resumes forward', () => {
    const h = clocked();
    h.at(0);
    h.animator.pause();
    h.animator.setTimeScale(-2);
    const seen: number[] = [];
    h.animator.tween({ from: -10, to: 0, ms: 100, easing: 'linear', onTick: (v) => seen.push(v) });
    h.at(0);
    h.animator.resume();
    h.animator.setTimeScale(0.5);
    h.at(100);
    h.at(200);
    expect(seen).toEqual([-10, -5, 0]);
    expect(h.animator.isActive()).toBe(false);
  });

  it('a tween on a target, eased or along a path, stands at its start and plays on from there too', () => {
    for (const path of [undefined, (from: number, to: number) => (u: number) => from + (to - from) * u]) {
      const h = clocked();
      h.at(0);
      let committed = 0;
      const target = createTarget<number>({ get: () => committed, set: (v) => { committed = v; } });
      const a = h.animator.tween({ target, to: 10, ms: 100, easing: 'linear', ...(path ? { interpolator: path } : {}) });
      h.at(0);
      a.setTimeScale(-2);
      a.pause();
      h.at(10);
      expect(target.read()).toBeCloseTo(0, 9);
      a.setTimeScale(1);
      a.resume();
      h.at(60);
      expect(target.read()).toBeCloseTo(5, 9);
      h.at(110);
      expect(target.read()).toBe(10);
      expect(h.animator.isActive()).toBe(false);
    }
  });

  it('a sub-ms tween shows its elapsed share of the way, not a 1 ms tween\'s', () => {
    const h = clocked();
    h.at(0);
    const seen: number[] = [];
    h.animator.tween({ from: 0, to: 1, ms: 1e-323, easing: 'linear', onTick: (v) => seen.push(v) });
    h.at(5e-324);
    expect(seen).toEqual([0.5]);
  });

  it('a sub-ms tween on a target shows its elapsed share of the way', () => {
    const h = clocked();
    h.at(0);
    let committed = 0;
    const target = createTarget<number>({ get: () => committed, set: (v) => { committed = v; } });
    h.animator.tween({ target, to: 1, ms: 0.5, easing: 'linear' });
    h.at(0.25);
    expect(target.read()).toBeCloseTo(0.5, 9);
  });
});
