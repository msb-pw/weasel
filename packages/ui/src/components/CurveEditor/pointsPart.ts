import type { EditPart } from '@weasel-js/ui-input';
import { trackedIndex } from './gestureTarget';
import type { ControlPoint } from './functionLayerTypes';

type Points = readonly ControlPoint[];

/** The part of a point list one edit changes, and what a layer's whole list says of it. */
export interface PointsPart extends EditPart<Points, Points> {
  of(points: Points): Points;
}

/** One point, followed by the object last written for it, else by its index while the list keeps its length. */
function follow(index: number) {
  let last: { point: ControlPoint; index: number; count: number } | null = null;
  return {
    set: (point: ControlPoint, at: number, count: number): void => { last = { point, index: at, count }; },
    clear: (): void => { last = null; },
    in: (points: Points): number | null => (last ? trackedIndex(points, last.point, last.index, last.count) : null),
    home: index,
  };
}

/** The point at `index`, gone once the list no longer holds it. */
function movedPoint(from: Points, index: number): PointsPart {
  const at = follow(index);
  at.set(from[index]!, index, from.length);
  // A caller that has yet to write an input back, or declines it, still holds the point as it was pressed.
  const find = (points: Points): number | null => {
    const pressed = points.indexOf(from[index]!);
    return pressed !== -1 ? pressed : at.in(points);
  };
  return {
    of: (points) => [points[index]!],
    read: (whole) => {
      const i = find(whole);
      return i === null ? undefined : [whole[i]!];
    },
    write: (whole, [point]) => {
      const i = find(whole);
      if (i === null) return whole;
      const next = whole.slice();
      next[i] = point!;
      at.set(point!, i, next.length);
      return next;
    },
  };
}

/** A point added at `index` to a list of `count`: no point at all until the list holds it, which is what a cancel goes
 *  back to. */
function addedPoint(index: number, count: number): PointsPart {
  const at = follow(index);
  return {
    of: (points) => (points.length > count ? [points[index]!] : []),
    read: (whole) => {
      const i = at.in(whole);
      return i === null ? [] : [whole[i]!];
    },
    write: (whole, [point]) => {
      const i = at.in(whole);
      const next = whole.slice();
      if (!point) {
        if (i !== null) next.splice(i, 1);
        at.clear();
        return next;
      }
      const to = i ?? Math.min(at.home, next.length);
      next.splice(to, i === null ? 0 : 1, point);
      at.set(point, to, next.length);
      return next;
    },
  };
}

/**
 * The part of `from` an edit whose first input is `next` changes: the one point it moved or added, so a caller's change
 * to the others outlives the edit. One that changes more than that, a delete or an undo, is of the whole list.
 */
export function pointsPart(from: Points, next: Points): PointsPart {
  const first = next.findIndex((p, i) => p !== from[i]);
  const added = next.length - from.length;
  if (first !== -1 && (added === 0 || added === 1) && next.slice(first + 1).every((p, i) => p === from[first + 1 - added + i])) {
    return added === 0 ? movedPoint(from, first) : addedPoint(first, from.length);
  }
  return { of: (points) => points, read: (whole) => whole, write: (_, points) => points };
}
