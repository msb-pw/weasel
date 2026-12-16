/**
 * A translucent line covers each pixel once, read back pixel by pixel: where its shaft runs under its head, at a sharp
 * turn and where it crosses itself. Two lines still blend over each other.
 */
import { afterEach, describe, expect, it } from 'vitest';
import type { Line3 } from '../index';
import { ahead, disposePasses, drawLines, level, offset, pixelAt, screen, unit } from './testing/drawLines';

afterEach(disposePasses);

const HALF_WHITE = [1, 1, 1, 0.5] as const;
/** Alpha 0.5 over transparent black, once: 128. Twice is 191. */
const ONCE = 128;
const draw = (lines: Line3[], draws?: Line3[][]) => drawLines(lines, { cam: level, draws });
const alphaNear = (rgba: number[], want: number) => expect(Math.abs(rgba[3]! - want)).toBeLessThanOrEqual(2);

describe('a translucent line', () => {
  it('covers the seam where its shaft runs under its head once', () => {
    const tail = ahead(6, -2.5);
    const tip = ahead(6, 2.5);
    const px = draw([{ runs: [{ points: [tail, tip] }], color: HALF_WHITE, width: 4 }]);
    const st = screen(tip, level);
    const back = unit(st, screen(tail, level));
    // The shaft stops 14.4 px back from the tip and the head's base is 16 px back: 15.2 px is under both.
    alphaNear(pixelAt(px, offset(st, back, 15.2, 0)), ONCE);
    alphaNear(pixelAt(px, offset(st, back, 40, 0)), ONCE);
  });

  it('covers a sharp turn once', () => {
    const corner = ahead(6, 1.5);
    const points = [ahead(6, -2, 0.6), corner, ahead(6, -2, -0.6)];
    const px = draw([{ runs: [{ points }], color: HALF_WHITE, width: 6, head: null }]);
    const sc = screen(corner, level);
    alphaNear(pixelAt(px, offset(sc, unit(sc, screen(ahead(6, -2), level)), 2, 0)), ONCE);
  });

  it('covers where it crosses itself once', () => {
    const points = [ahead(6, -2, -1), ahead(6, 2, 1), ahead(6, 2, -1), ahead(6, -2, 1)];
    const px = draw([{ runs: [{ points }], color: HALF_WHITE, width: 4, head: null }]);
    alphaNear(pixelAt(px, screen(ahead(6, 0), level)), ONCE);
  });

  it('still blends over another line, in one draw or two', () => {
    const across: Line3 = { runs: [{ points: [ahead(6, -2, -1), ahead(6, 2, 1)] }], color: HALF_WHITE, width: 4, head: null };
    const up: Line3 = { runs: [{ points: [ahead(6, 2, -1), ahead(6, -2, 1)] }], color: HALF_WHITE, width: 4, head: null };
    const center = screen(ahead(6, 0), level);
    alphaNear(pixelAt(draw([across, up]), center), 191);
    alphaNear(pixelAt(draw([across], [[up]]), center), 191);
  });

  it('is covered by an opaque line drawn after it', () => {
    const under: Line3 = { runs: [{ points: [ahead(6, -2, -1), ahead(6, 2, 1)] }], color: [1, 0, 0, 0.5], width: 4, head: null };
    const over: Line3 = { runs: [{ points: [ahead(6, 2, -1), ahead(6, -2, 1)] }], color: [1, 1, 1, 1], width: 4, head: null };
    expect(pixelAt(draw([under, over]), screen(ahead(6, 0), level))).toEqual([255, 255, 255, 255]);
  });
});
