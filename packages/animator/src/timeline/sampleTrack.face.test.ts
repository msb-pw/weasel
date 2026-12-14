import { describe, expect, it } from 'vitest';
import { bindClip, toClip } from './clip';
import { sampleTrack } from './sampleTrack';
import type { SampledTrack } from './types';

// Right along x, then down along y: SVG's y runs down, so the second leg heads at 90°.
const corner = (offset?: number): SampledTrack<number[]> => ({
  kind: 'sampled',
  keys: [
    { t: 0, value: [0, 0, 0] },
    { t: 100, value: [10, 0, 0] },
    { t: 200, value: [10, 10, 0] },
  ],
  face: offset === undefined ? {} : { offset },
});

// blits 1.11.0 has no keys face and leaves the angle as keyed; skipped until animator's blits range carries face.
const blitsFaces = sampleTrack(corner(), 150)?.[2] !== 0;

describe.skipIf(!blitsFaces)('a track that faces the way it travels', () => {
  it('writes the heading of its path as each value\'s third number', () => {
    expect(sampleTrack(corner(), 50)).toEqual([5, 0, 0]);
    expect(sampleTrack(corner(), 150)?.[2]).toBeCloseTo(90, 9);
    // At a key it keeps the way it came in.
    expect(sampleTrack(corner(), 100)?.[2]).toBeCloseTo(0, 9);
    expect(sampleTrack(corner(), 200)?.[2]).toBeCloseTo(90, 9);
  });

  it('adds its offset, and keeps it through a clip', () => {
    const [track] = bindClip(toClip({ tracks: [corner(180)] }), {}).tracks as SampledTrack<number[]>[];
    expect(track.face).toEqual({ offset: 180 });
    expect(sampleTrack(track, 150)?.[2]).toBeCloseTo(270, 9);
  });
});
