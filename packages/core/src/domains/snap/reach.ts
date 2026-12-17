/** A source's reach, as each host answers it: screen px about a probe, read back into the host's own points. */

import type { Point } from '@weasel-js/geom';
import type { SnapProbeAt } from './types';

/** An axis-aligned box in a host's point type. An open side is infinite. */
export interface SnapExtent<P = Point> {
  min: P;
  max: P;
}

/**
 * How far from its probes a source's targets count. Both questions are about where the probe would land: ask them of
 * the locus a source would yield, not of geometry the locus was derived from. Each may take in something just out of
 * reach, which the session then drops, and neither leaves out anything in it.
 */
export interface SnapReach<P = Point> {
  /** The reach, in screen px, the session applies to this source: its own `reachPx`, else the canvas's. Candidates
   *  past it are dropped anyway. */
  reachPx: number;
  /** A box holding every place the gesture can carry `probe` within reach: what to query an index with, or to test a
   *  line or plane across an axis against. Its `min` is past its `max` when nothing is in reach. */
  reachBounds(probe: SnapProbeAt<P>): SnapExtent<P>;
  /** Whether `target`, a point or any part of a box, is where `probe` could land within reach. */
  inReach(probe: SnapProbeAt<P>, target: P | SnapExtent<P>): boolean;
}

/** Widens a bound past the rounding between a source's tests and the session's. */
const EPS = 1e-9;

/**
 * The reach of a 2D host whose view draws a unit along each axis at `pxPerUnit`, unturned; default 1. A part of a
 * host's own session, spread into what it hands `collect`.
 */
export function createSnapReach2d(reachPx: number, pxPerUnit: Point = { x: 1, y: 1 }): SnapReach {
  const { x: sx, y: sy } = pxPerUnit;
  // An axis scaled to nothing puts everything along it in reach.
  const rx = sx > 0 ? reachPx / sx : Infinity;
  const ry = sy > 0 ? reachPx / sy : Infinity;
  return {
    reachPx,
    reachBounds({ at }) {
      const ex = rx + EPS * (1 + Math.abs(at.x));
      const ey = ry + EPS * (1 + Math.abs(at.y));
      return { min: { x: at.x - ex, y: at.y - ey }, max: { x: at.x + ex, y: at.y + ey } };
    },
    inReach({ at }, target) {
      const box = 'min' in target ? target : null;
      const { x, y } = target as Point;
      const dx = box ? Math.max(box.min.x - at.x, 0, at.x - box.max.x) : Math.abs(x - at.x);
      const dy = box ? Math.max(box.min.y - at.y, 0, at.y - box.max.y) : Math.abs(y - at.y);
      const slack = EPS * ((1 + Math.abs(at.x)) * sx + (1 + Math.abs(at.y)) * sy);
      return Math.hypot(dx * sx, dy * sy) <= reachPx + slack;
    },
  };
}
