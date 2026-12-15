import { describe, expect, it } from 'vitest';
import { resolveKeyEasing, type ClipKey } from '@weasel-js/animator';
import { easingDataOf } from '@weasel-js/geom';
import type { Frame } from '@weasel-js/svg/internal';
import { scalarOf } from './keyframes';
import type { LottieKeyframe } from './types';

/** A span from 0 to 30 over one second, eased by `easing`, keyed at 60 frames a second. */
const keysOf = (easing: ClipKey['easing']): LottieKeyframe[] => {
  const frames: Frame[] = [{ t: 0, value: 0, text: '0', easing: undefined }, { t: 1000, value: 30, text: '30', easing }];
  const scalar = scalarOf(frames, (f) => f.value as number, 60);
  if (scalar.a !== 1) throw new Error('expected keyframes');
  return scalar.k;
};

/** `keys` at frame `f` as lottie-web reads keyframes whose spans are linear or held, the later of two at one frame winning. */
const valueAt = (keys: readonly LottieKeyframe[], f: number): number => {
  let i = 0;
  while (i + 1 < keys.length && keys[i + 1].t <= f) i++;
  const [a, b] = [keys[i], keys[i + 1]];
  if (b === undefined || a.h === 1) return a.s[0];
  return a.s[0] + ((b.s[0] - a.s[0]) * (f - a.t)) / (b.t - a.t);
};

describe('scalarOf', () => {
  it('writes steps of every jump as held keyframes tracing what the easing holds', () => {
    for (const jump of ['start', 'end', 'none', 'both'] as const) {
      const easing = { steps: 3, jump };
      const keys = keysOf(easing);
      const fn = resolveKeyEasing(easing);
      for (const f of [1, 12, 19.9, 20.1, 33, 41, 59]) {
        expect([jump, f, valueAt(keys, f)]).toEqual([jump, f, expect.closeTo(30 * fn(f / 60), 3)]);
      }
      expect(keys.at(-1)).toEqual({ t: 60, s: [30] });
    }
  });

  it('writes one step that jumps at its end as a single hold', () => {
    expect(keysOf({ steps: 1 })).toEqual([{ t: 0, s: [0], h: 1 }, { t: 60, s: [30] }]);
  });

  it('writes a named curve with no tangents as the points blits stores it as, each span linear', () => {
    const keys = keysOf('easeInOutQuad');
    const fn = resolveKeyEasing('easeInOutQuad');
    expect(keys.length).toBe((easingDataOf('easeInOutQuad') as { linear: unknown[] }).linear.length);
    for (const key of keys) expect(key.s[0]).toBeCloseTo(30 * fn(key.t / 60), 3);
    expect(keys.slice(0, -1).every((k) => k.h === undefined && k.o?.x[0] === 0 && k.i?.x[0] === 1)).toBe(true);
  });

  it('writes a bounce as a keyframe at each contact and peak, each span a quad bezier', () => {
    const keys = keysOf('easeOutBounce');
    expect(keys.map((k) => k.s[0])).toEqual([0, 30, 22.5, 30, 28.125, 30, 29.5313, 30]);
    const quadIn = { o: { x: [0.3333], y: [0] }, i: { x: [0.6667], y: [0.3333] } };
    const quadOut = { o: { x: [0.3333], y: [0.6667] }, i: { x: [0.6667], y: [1] } };
    expect(keys.slice(0, -1).map(({ o, i }) => ({ o, i }))).toEqual([quadIn, quadOut, quadIn, quadOut, quadIn, quadOut, quadIn]);
  });
});
