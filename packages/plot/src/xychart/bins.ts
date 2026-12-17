/**
 * An xychart's series binned along its category axis, for a view too small to tell one value from the next. A bin keeps
 * what a reader would take from the marks it stands for: how many there are, the least and greatest of them, and their
 * mean. Everything here is one-dimensional, in values and in places along an axis, so a host lays the bins along
 * whichever direction of its own space it lays the axis.
 */
import type { XyScales } from './compile';

/** One series' bins, in order along the category axis; the arrays run in step, and a bin holding no value is left out. */
export interface XyBins {
  /** How much of the category axis each bin covers. */
  readonly size: number;
  /** Where each bin starts along the category axis: a multiple of `size`. */
  readonly start: Float64Array;
  /** The least, the greatest and the mean of the values in each, in the chart's own units. */
  readonly min: Float64Array;
  readonly max: Float64Array;
  readonly mean: Float64Array;
  /** How many values each holds. */
  readonly count: Uint32Array;
}

/** The finite values of a series binned `size` apart along the category axis `slots` places them on, in either order. */
export function binXySeries(values: readonly number[], slots: XyScales['slots'], size: number): XyBins {
  let lo = Infinity;
  let hi = -Infinity;
  const n = Math.min(values.length, slots.length);
  for (let i = 0; i < n; i++) {
    const at = Math.floor(slots[i]! / size);
    if (!Number.isFinite(values[i]!) || !Number.isFinite(at)) continue;
    if (at < lo) lo = at;
    if (at > hi) hi = at;
  }
  const span = hi >= lo ? hi - lo + 1 : 0;
  const min = new Float64Array(span).fill(Infinity);
  const max = new Float64Array(span).fill(-Infinity);
  const mean = new Float64Array(span);
  const count = new Uint32Array(span);
  for (let i = 0; i < n; i++) {
    const v = values[i]!;
    const b = Math.floor(slots[i]! / size) - lo;
    if (!Number.isFinite(v) || !Number.isFinite(b)) continue;
    if (v < min[b]!) min[b] = v;
    if (v > max[b]!) max[b] = v;
    count[b]!++;
    // A running mean, which a sum of huge values would overflow.
    mean[b]! += (v - mean[b]!) / count[b]!;
  }
  let kept = 0;
  const start = new Float64Array(span);
  for (let b = 0; b < span; b++) {
    if (count[b] === 0) continue;
    start[kept] = (lo + b) * size;
    min[kept] = min[b]!;
    max[kept] = max[b]!;
    // A mean rounded a step past its own values would draw outside them.
    mean[kept] = Math.min(max[b]!, Math.max(min[b]!, mean[b]!));
    count[kept] = count[b]!;
    kept++;
  }
  const cut = <A extends Float64Array | Uint32Array>(a: A): A => a.subarray(0, kept) as A;
  return { size, start: cut(start), min: cut(min), max: cut(max), mean: cut(mean), count: cut(count) };
}
