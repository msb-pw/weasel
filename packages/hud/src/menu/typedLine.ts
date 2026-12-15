import { hangs } from '@weasel-js/text';
import type { TextLine } from './textWidth';

/**
 * A line of typed text set against `right`, in the visual order the renderer
 * lays it out in: with a bidi engine registered, a right-to-left stretch reads
 * from its right end. Offsets are code points into the text.
 */
export interface TypedLine {
  /** Where the line's ink starts. */
  left: number;
  /** The caret's x at offset `i`: after the character before it, or before the first. */
  xAt(i: number): number;
  /** The x of each side of offset `i`: after the character before it, and before the one after it. The two differ
   *  where the direction changes; either is undefined at an end of the text. */
  sides(i: number): { after?: number; before?: number };
  /** The spans `[from, to)` covers on screen, left to right, touching ones joined. */
  spans(from: number, to: number): Array<[number, number]>;
  /** Which of `stops`, ascending offsets, has an edge nearest `x`. Where the direction changes an offset has two
   *  edges, after the character before it and before the one after it, and either counts. */
  nearest(x: number, stops: readonly number[]): number;
}

/** `text`, laid out as `line`, with its ink ending at `right`, as the renderer right-aligns it. */
export function typedLine(text: string, right: number, line: TextLine): TypedLine {
  const cells = line.cells;
  const cps = Array.from(text, (c) => c.codePointAt(0)!);
  const n = cells.length;
  // The renderer aligns a line on its ink: its trailing white space hangs past `right`, or, in a right-to-left
  // paragraph, reorders to the left and hangs off that side.
  let hung = 0;
  for (let k = n - 1; k >= 0 && hangs(cps[k]!); k--) hung += cells[k]!.width;
  const origin = right - line.width + (hung > 0 && !cells[n - 1]!.rtl ? hung : 0);
  /** The x of the side of cell `k` logically after it, or before it. */
  const after = (k: number) => origin + cells[k]!.x + (cells[k]!.rtl ? 0 : cells[k]!.width);
  const before = (k: number) => origin + cells[k]!.x + (cells[k]!.rtl ? cells[k]!.width : 0);
  const sides = (i: number) => ({
    ...(i > 0 && i <= n ? { after: after(i - 1) } : {}),
    ...(i >= 0 && i < n ? { before: before(i) } : {}),
  });
  const xAt = (i: number) => (i > 0 && i <= n ? after(i - 1) : n > 0 ? before(0) : right);
  return {
    left: origin,
    xAt,
    sides,
    spans(from, to) {
      const out: Array<[number, number]> = [];
      const boxes = cells.slice(Math.max(0, from), Math.min(n, to)).filter((c) => c.width > 0)
        .map((c) => [origin + c.x, origin + c.x + c.width] as [number, number]).sort((a, b) => a[0] - b[0]);
      for (const b of boxes) {
        const last = out[out.length - 1];
        if (last !== undefined && b[0] - last[1] < 1e-6) last[1] = Math.max(last[1], b[1]);
        else out.push(b);
      }
      return out;
    },
    nearest(x, stops) {
      let best = stops[0] ?? 0;
      let gap = Infinity;
      for (const s of stops) {
        const { after: a, before: b } = sides(s);
        for (const at of [a, b, n === 0 ? right : undefined]) {
          if (at === undefined) continue;
          const d = Math.abs(at - x);
          if (d < gap || (d === gap && s < best)) { best = s; gap = d; }
        }
      }
      return best;
    },
  };
}
