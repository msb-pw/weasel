import { describe, expect, it } from 'vitest';
import { createSnapReach2d } from './reach';
import type { SnapProbeAt } from './types';

const probe: SnapProbeAt = { id: 'p', at: { x: 100, y: 50 }, role: 'pointer' };

describe('createSnapReach2d', () => {
  it('measures a point in screen px, on each axis at its own scale', () => {
    const reach = createSnapReach2d(8, { x: 4, y: 1 });
    expect(reach.inReach(probe, { x: 102, y: 50 })).toBe(true);
    expect(reach.inReach(probe, { x: 103, y: 50 })).toBe(false);
    expect(reach.inReach(probe, { x: 100, y: 58 })).toBe(true);
    // 6 px each way: inside the bounds, outside the reach.
    expect(reach.inReach(probe, { x: 101.5, y: 56 })).toBe(false);
  });

  it('bounds the reach, a hair outside it', () => {
    const { min, max } = createSnapReach2d(8, { x: 4, y: 1 }).reachBounds(probe);
    expect(min).toEqual({ x: expect.closeTo(98, 5), y: expect.closeTo(42, 5) });
    expect(max).toEqual({ x: expect.closeTo(102, 5), y: expect.closeTo(58, 5) });
    expect(min.x).toBeLessThan(98);
    expect(max.y).toBeGreaterThan(58);
  });

  it('reaches a box any part of which is in reach, unbounded sides included', () => {
    const reach = createSnapReach2d(8);
    expect(reach.inReach(probe, { min: { x: 105, y: 0 }, max: { x: 900, y: 900 } })).toBe(true);
    expect(reach.inReach(probe, { min: { x: 0, y: 0 }, max: { x: 900, y: 900 } })).toBe(true);
    expect(reach.inReach(probe, { min: { x: 105, y: -Infinity }, max: { x: 105, y: Infinity } })).toBe(true);
    expect(reach.inReach(probe, { min: { x: 109, y: -Infinity }, max: { x: 109, y: Infinity } })).toBe(false);
  });

  it('takes in everything with no limit', () => {
    const reach = createSnapReach2d(Infinity);
    expect(reach.inReach(probe, { x: 1e9, y: -1e9 })).toBe(true);
    expect(reach.reachBounds(probe)).toEqual({ min: { x: -Infinity, y: -Infinity }, max: { x: Infinity, y: Infinity } });
  });
});
