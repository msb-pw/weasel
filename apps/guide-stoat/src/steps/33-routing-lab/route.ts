import { aabbCenter, linePath, PathBuilder, withCorner, type Path, type PolygonPath } from '@weasel-js/core';

export type Point = { x: number; y: number };
/** A box as the route reads it: where it is and how big, unturned. */
export type Rect = { x: number; y: number; width: number; height: number };
export type Side = 'left' | 'right' | 'top' | 'bottom';
export type RouteStyle = 'straight' | 'elbow' | 'curved';

// --8<-- [start:route-settings]
/** The levers a route is tuned by. */
export interface RouteSettings {
  /** The line's shape: straight from side to side, an elbow of level and upright legs, or a curve. */
  style: RouteStyle;
  /** The side of the first box the route leaves by. Left out, the side facing the second box. The route arrives
   *  at the second box along the same axis, on the side that faces the first. */
  side?: Side;
  /** How far an elbow runs out of the first box before it turns. Left out, half the gap between the two sides. */
  stub?: number;
  /** The radius of an elbow's corners. 0 leaves them sharp; a radius longer than a leg is cut to fit it. */
  radius: number;
  /** How far a curve's control points reach out of each side, as a share of the distance between the ends. */
  tension: number;
}
// --8<-- [end:route-settings]

/** A route, and how it was built. */
export interface Route {
  /** The line between the boxes, in the boxes' own coordinates. */
  path: Path;
  /** The side it left by, and how long its stub came to: the pinned levers, or what the route chose. */
  side: Side;
  stub: number;
  /** The construction: the lines the path was built on, and the points it turns at or pulls toward. */
  frame: Point[][];
  points: Point[];
}

/** The settings a route starts from: an elbow with a small radius, its side and stub chosen for it. */
export const DEFAULTS: RouteSettings = { style: 'elbow', radius: 12, tension: 0.5 };

const NORMAL: Record<Side, Point> = {
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 }, top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 },
};
const level = (side: Side) => side === 'left' || side === 'right';
const along = (p: Point, n: Point, d: number): Point => ({ x: p.x + n.x * d, y: p.y + n.y * d });

/** The middle of one side of a box. */
function anchorOf(box: Rect, side: Side): Point {
  const c = aabbCenter(box);
  const n = NORMAL[side];
  return { x: c.x + (n.x * box.width) / 2, y: c.y + (n.y * box.height) / 2 };
}

/** The side of `box` that faces `other`: left or right where the two are further apart across than down. */
function facing(box: Rect, other: Rect): Side {
  const a = aabbCenter(box);
  const b = aabbCenter(other);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'bottom' : 'top';
}

/** The side of `box` facing `other` along one axis. */
function facingOn(box: Rect, other: Rect, levelAxis: boolean): Side {
  const a = aabbCenter(box);
  const b = aabbCenter(other);
  if (levelAxis) return b.x >= a.x ? 'right' : 'left';
  return b.y >= a.y ? 'bottom' : 'top';
}

/** An open line through `points`, every point but the ends rounded to `radius`. */
function cornered(points: readonly Point[], radius: number): PolygonPath {
  const b = new PathBuilder().autoOrigin().moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) b.lineTo(p.x, p.y);
  let path = b.build();
  if (radius <= 0) return path;
  for (let i = 1; i < points.length - 1; i++) path = withCorner(path, i, { shape: 'round', radius });
  return path;
}

/** `points` without a point that repeats the one before it. */
function distinct(points: readonly Point[]): Point[] {
  return points.filter((p, i) => i === 0 || p.x !== points[i - 1].x || p.y !== points[i - 1].y);
}

// --8<-- [start:route]
/** The route of a link from one box to another. A pure function of its arguments: the lab tunes it, and the same
 *  function can route a link in any app. */
export function route(from: Rect, to: Rect, settings: RouteSettings): Route {
  const side = settings.side ?? facing(from, to);
  const arrive = facingOn(to, from, level(side));
  const start = anchorOf(from, side);
  const end = anchorOf(to, arrive);
  const out = NORMAL[side];
  // How far the second side lies ahead of the first, along the way the route leaves.
  const gap = (end.x - start.x) * out.x + (end.y - start.y) * out.y;
  const stub = settings.stub ?? Math.round(gap > 16 ? gap / 2 : 24);
  if (settings.style === 'straight') {
    return { path: linePath(start, end), side, stub, frame: [], points: [] };
  }
  if (settings.style === 'curved') {
    const reach = settings.tension * Math.hypot(end.x - start.x, end.y - start.y);
    const c1 = along(start, out, reach);
    const c2 = along(end, NORMAL[arrive], reach);
    const path = new PathBuilder().autoOrigin().moveTo(start.x, start.y)
      .curveTo(c1.x, c1.y, c2.x, c2.y, end.x, end.y).build();
    return { path, side, stub, frame: [[start, c1], [end, c2]], points: [c1, c2] };
  }
  const turn = along(start, out, stub);
  const across = level(side) ? { x: turn.x, y: end.y } : { x: end.x, y: turn.y };
  const line = distinct([start, turn, across, end]);
  return { path: cornered(line, settings.radius), side, stub, frame: [line], points: line.slice(1, -1) };
}
// --8<-- [end:route]
