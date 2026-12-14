import { aabbCenter, linePath, rotatePoint, type DerivedDep, type Path, type RectPose, type Stroke } from '@weasel-js/core';

/** The key a link's two functions are registered under: what a saved file holds in place of them. */
export const LINK_KEY = 'stoat:link';
/** A link's line: gray, two world units wide, with an arrowhead at the box it runs to. */
export const LINK_STROKE: Stroke = { paint: { color: '#525252' }, width: 2, markerEnd: 'arrow' };

type At = { x: number; y: number };
/** One end of a link as the scene hands it over: the box and the pose it is shown at, in the link's own frame.
 *  `undefined` for a box the scene no longer holds. */
type End = DerivedDep<RectPose> | undefined;

/** Where the straight line from a box's center toward `toward` crosses the box's edge, or `null` when `toward`
 *  is inside the box. */
function edgeToward(box: RectPose, toward: At): At | null {
  const center = aabbCenter(box);
  const turn = box.rotation ?? 0;
  // A turned box's edges are straight in its own frame, so the target is turned back into it first.
  const aim = rotatePoint(toward.x, toward.y, center.x, center.y, -turn);
  const dx = aim.x - center.x;
  const dy = aim.y - center.y;
  // The share of the way to the target at which the line meets an edge. At 1 or more, the target is inside.
  const share = Math.min(box.width / 2 / Math.abs(dx), box.height / 2 / Math.abs(dy));
  if (!(share < 1)) return null;
  return rotatePoint(center.x + dx * share, center.y + dy * share, center.x, center.y, turn);
}

/** The two points a link runs between: on each box's edge, along the line between their centers. `null` while a box
 *  is missing or one's center is inside the other. */
function endsOf([from, to]: readonly End[]): [At, At] | null {
  if (!from || !to) return null;
  const a = edgeToward(from.pose, aabbCenter(to.pose));
  const b = edgeToward(to.pose, aabbCenter(from.pose));
  return a && b ? [a, b] : null;
}

/** A link's `derivePath`: the line the kit's painter draws and a press picks. `null` draws nothing. */
export function linkPath(_link: unknown, ends: readonly End[]): Path | null {
  const line = endsOf(ends);
  return line && linePath(line[0], line[1]);
}

/** A link's `derivePose`: the box around that line, which the selection's frame is drawn on. `null` leaves the
 *  link at the pose it stores. */
export function linkPose(_link: unknown, ends: readonly End[]): RectPose | null {
  const line = endsOf(ends);
  if (!line) return null;
  const [a, b] = line;
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}
