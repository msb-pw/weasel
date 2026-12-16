import { describe, expect, it } from 'vitest';
import { createClock } from './clock';
import { emptyMix } from './pbt.fixture';

const LOOP = { duration: 400, loop: true, seekable: false, step: 30 } as const;
const place = ({ clock }: ReturnType<typeof createClock>) => ({ elapsed: clock.elapsed, pass: clock.pass, phase: clock.phase });

describe('ClockHandle.runTo', () => {
  it("stands at the start of the later pass on a pass's line, and at the end of the earlier with 'end'", () => {
    for (const mix of [undefined, emptyMix]) {
      const start = createClock({ ...LOOP, ...(mix ? { mix } : {}) });
      start.runTo(800);
      expect(place(start)).toEqual({ elapsed: 800, pass: 2, phase: 0 });
      const end = createClock({ ...LOOP, ...(mix ? { mix } : {}) });
      end.runTo(800, { line: 'end' });
      expect(place(end)).toEqual({ elapsed: 800, pass: 1, phase: 1 });
    }
  });

  it('reports the last frame where it stands, in steps no longer than asked', () => {
    const h = createClock(LOOP);
    const frames: [number, number][] = [];
    h.onFrame((elapsed, pass) => frames.push([elapsed, pass]));
    h.runTo(400, { line: 'end', step: 150 });
    expect(frames).toEqual([[0, 0], [150, 0], [300, 0], [400, 0]]);
  });

  it('moves a clock already on the line to the other side of it', () => {
    const h = createClock({ ...LOOP, start: 400 });
    let heard = 0;
    h.clock.subscribe(() => { heard++; });
    h.runTo(400, { line: 'end' });
    expect(place(h)).toEqual({ elapsed: 400, pass: 0, phase: 1 });
    expect(heard).toBe(1);
    h.runTo(400, { line: 'end' });
    expect(heard).toBe(1);
  });

  it('plays on from the end of a pass into the next', () => {
    const h = createClock(LOOP);
    h.runTo(400, { line: 'end' });
    h.clock.rate = 1;
    h.clock.sync(5000);
    h.clock.sync(5100);
    expect(place(h)).toEqual({ elapsed: 500, pass: 1, phase: 0.25 });
  });

  it('lands exactly, whatever its steps sum to', () => {
    const duration = 1000 / 60;
    const h = createClock({ duration, loop: true, seekable: false, speed: 3 });
    h.runTo(7 * duration, { step: 0.7 });
    expect(place(h)).toEqual({ elapsed: 7 * duration, pass: 7, phase: 0 });
  });

  it('pauses a clock already past the time, and leaves it there', () => {
    const h = createClock({ ...LOOP, rate: 1, start: 500 });
    h.runTo(200);
    expect(h.clock.elapsed).toBe(500);
    expect(h.clock.rate).toBe(0);
  });

  it('stops at the end of a run that ends', () => {
    const h = createClock({ ...LOOP, loop: 2 });
    h.runTo(Number.POSITIVE_INFINITY);
    expect(h.clock.elapsed).toBe(800);
    expect(h.clock.ended).toBe(true);
  });

  it('refuses a step that is not positive, and a time the run never reaches, leaving the clock alone', () => {
    const bare = createClock({ duration: 400, loop: true, rate: 1 });
    expect(() => bare.runTo(100)).toThrow(RangeError);
    expect(() => bare.runTo(100, { step: 0 })).toThrow(RangeError);
    expect(() => bare.runTo(Number.POSITIVE_INFINITY, { step: 10 })).toThrow(RangeError);
    expect(() => bare.runTo(Number.NaN, { step: 10 })).toThrow(RangeError);
    expect(bare.clock.rate).toBe(1);
  });
});
