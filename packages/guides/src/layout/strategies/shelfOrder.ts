import type { Rect } from '@weasel-js/geom';
import type { ContainerBounds, LayoutChild } from '@weasel-js/core';

/** Whether `reach` passes `limit` by more than floating-point rounding. */
export const exceeds = (reach: number, limit: number): boolean => reach - limit > Math.abs(limit) * 1e-12;

/** How many steps replaying one row of shelves may take before it settles for reading order. */
const BUDGET = 4096;

interface Read<TPose> {
  c: LayoutChild<TPose>;
  r: Rect;
  /** 1 for a child with width and height, 0 for one missing either. */
  solid: number;
}

/** Top to bottom, then left to right; among children sharing a top-left, one with no width or no height first, then by id. */
const byReading = <TPose,>(a: Read<TPose>, b: Read<TPose>): number =>
  a.r.y - b.r.y || a.r.x - b.r.x || a.solid - b.solid || (a.c.id < b.c.id ? -1 : a.c.id > b.c.id ? 1 : 0);

/**
 * `row`, children sharing one top y in reading order, in an order that shelving them in `bounds` with `gap` puts
 * each back where it is, or `null` when none is found within the budget. With no gap, a shelf of zero height and
 * the shelf after it share a y, and each starts at the left edge, so reading order alone mixes their children.
 * Each step takes a child where the shelf being filled goes on, before one that starts the next shelf at the same
 * y, which only a shelf with no height can do.
 */
function replayRow<TPose>(row: readonly Read<TPose>[], bounds: ContainerBounds, gap: number): Read<TPose>[] | null {
  const at = new Map<number, Read<TPose>[]>();
  for (const e of row) {
    const list = at.get(e.r.x);
    if (list === undefined) at.set(e.r.x, [e]);
    else list.push(e);
  }
  const used = new Set<Read<TPose>>();
  const path: Read<TPose>[] = [];
  let steps = 0;
  const go = (x: number, shelf: number): boolean => {
    if (path.length === row.length) return true;
    if (++steps > BUDGET) return false;
    const next: [Read<TPose>, number, number][] = [];
    for (const e of at.get(bounds.x + x) ?? []) {
      if (!used.has(e) && !(x > 0 && exceeds(x + e.r.width, bounds.width))) next.push([e, x + e.r.width + gap, Math.max(shelf, e.r.height)]);
    }
    if (x > 0 && shelf + gap === 0) {
      for (const e of at.get(bounds.x) ?? []) {
        if (!used.has(e) && exceeds(x + e.r.width, bounds.width)) next.push([e, e.r.width + gap, e.r.height]);
      }
    }
    for (const [e, nx, ns] of next) {
      used.add(e);
      path.push(e);
      if (go(nx, ns)) return true;
      used.delete(e);
      path.pop();
    }
    return false;
  };
  return go(0, 0) ? path : null;
}

/**
 * `children` in the order shelving them read: shelf by shelf, left to right. Children are read top to bottom and left
 * to right; a row where two share a top-left — a child with no width beside the next, or shelves with no height
 * sharing a y — is replayed against `bounds` and `gap` to find the order that put them there, and read as it stands
 * when none does. Ties left after that break by id, so children nobody has arranged yet still have an order.
 */
export function shelfOrder<TPose>(
  children: ReadonlyArray<LayoutChild<TPose>>,
  rectOf: (pose: TPose) => Rect,
  bounds: ContainerBounds,
  gap: number,
): LayoutChild<TPose>[] {
  const read = children
    .map((c): Read<TPose> => {
      const r = rectOf(c.pose);
      return { c, r, solid: r.width > 0 && r.height > 0 ? 1 : 0 };
    })
    .sort(byReading);
  const out: LayoutChild<TPose>[] = [];
  for (let i = 0; i < read.length;) {
    let j = i + 1;
    let shared = false;
    for (; j < read.length && read[j]!.r.y === read[i]!.r.y; j++) shared ||= read[j]!.r.x === read[j - 1]!.r.x;
    const row = read.slice(i, j);
    for (const e of (shared ? replayRow(row, bounds, gap) : null) ?? row) out.push(e.c);
    i = j;
  }
  return out;
}
