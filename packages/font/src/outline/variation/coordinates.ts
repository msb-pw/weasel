/**
 * Where a variable font's instance stands on each axis: its `fvar` coordinates normalized to −1…1 and bent by
 * `avar`, the form every variation table states its regions in.
 */

import { getOwn } from '@weasel-js/registry';
import { tableOf } from '../sfnt';
import { tagAt } from '../tag';
import { inRange } from './inRange';

/** An instance's place on each axis in user units, by axis tag. */
export type Coordinates = Readonly<Record<string, number>>;

/** Throws a `RangeError` on a table that runs past its end. */
function readAxes(fvar: DataView): { tag: string; min: number; standard: number; max: number }[] {
  const fixed = (at: number) => fvar.getInt32(at) / 65536;
  const start = fvar.getUint16(4);
  const size = fvar.getUint16(10);
  return Array.from({ length: fvar.getUint16(8) }, (_, i) => {
    const at = start + i * size;
    return { tag: tagAt(fvar, at), min: fixed(at + 4), standard: fixed(at + 8), max: fixed(at + 12) };
  });
}

/** Each axis's `avar` map as `[from, to]` pairs, or `null` when the table cannot be read for `axisCount` axes. */
function readSegmentMaps(avar: DataView, axisCount: number): (readonly [number, number])[][] | null {
  return inRange(() => {
    if (avar.getUint16(6) !== axisCount) return null;
    let at = 8;
    return Array.from({ length: axisCount }, () => {
      const count = avar.getUint16(at);
      at += 2;
      return Array.from({ length: count }, () => {
        const pair = [avar.getInt16(at) / 16384, avar.getInt16(at + 2) / 16384] as const;
        at += 4;
        return pair;
      });
    });
  });
}

/** Can the `avar` of `sfnt` be read for the axes its `fvar` states? True of a font with no `avar`. */
export function hasReadableAvar(sfnt: ArrayBuffer): boolean {
  const fvar = tableOf(sfnt, 'fvar');
  const avar = tableOf(sfnt, 'avar');
  if (!avar) return true;
  const axes = fvar && inRange(() => readAxes(fvar));
  return !!axes && readSegmentMaps(avar, axes.length) !== null;
}

/** `v` through the piecewise-linear `map`; unchanged by one whose stops do not ascend. */
function bent(map: readonly (readonly [number, number])[], v: number): number {
  for (let i = 1; i < map.length; i++) if (map[i]![0] <= map[i - 1]![0]) return v;
  const after = map.findIndex(([from]) => from >= v);
  if (map.length === 0) return v;
  if (after < 0) return v + map[map.length - 1]![1] - map[map.length - 1]![0];
  const [from, to] = map[after]!;
  if (from === v || after === 0) return v + to - from;
  const [prevFrom, prevTo] = map[after - 1]!;
  return prevTo + ((v - prevFrom) * (to - prevTo)) / (from - prevFrom);
}

/**
 * `coordinates` normalized, one number an axis in `fvar` order, rounded to the 1/16384 the tables count in. An axis it
 * does not name, or one whose range is out of order, stands at its default, 0. `null` when the font's `fvar` cannot be
 * read.
 */
export function normalizedCoordinates(sfnt: ArrayBuffer, coordinates: Coordinates): number[] | null {
  const fvar = tableOf(sfnt, 'fvar');
  const axes = fvar && inRange(() => readAxes(fvar));
  if (!axes) return null;
  const avar = tableOf(sfnt, 'avar');
  const maps = avar && readSegmentMaps(avar, axes.length);
  return axes.map(({ tag, min, standard, max }, i) => {
    const asked = getOwn(coordinates, tag);
    if (asked === undefined || !Number.isFinite(asked) || min > standard || standard > max) return 0;
    const v = Math.min(max, Math.max(min, asked));
    const side = v < standard ? standard - min : max - standard;
    const linear = side === 0 ? 0 : (v - standard) / side;
    return Math.round((maps ? bent(maps[i]!, linear) : linear) * 16384) / 16384;
  });
}

/** The share of one axis's region `start…peak…end` that applies at `v`: 1 at the peak, 0 outside it. */
export function axisScalar(v: number, start: number, peak: number, end: number): number {
  // A region that does not depend on this axis, or whose stops the format calls invalid, leaves it out.
  if (peak === 0 || v === peak || start > peak || peak > end || (start < 0 && end > 0)) return 1;
  if (v <= start || v >= end) return 0;
  return v < peak ? (v - start) / (peak - start) : (end - v) / (end - peak);
}
