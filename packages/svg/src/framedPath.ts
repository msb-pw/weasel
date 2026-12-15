/**
 * A stroked path under a skew or an uneven scale, kept in a frame of its own rather than baked
 * into the document's coordinates. SVG strokes a path before its transform, so the stroke's width,
 * its caps, its dashes, and where a trim cuts it are all measured there, and the transform then
 * stretches them; geometry baked through the transform has no frame left to stroke in. A scene
 * node draws in its pose's frame (`poseFrameOf`), which holds the same transform about the box's
 * center.
 */
import { boundsOfPath, transformPath, type Path, type PoseLinear } from '@weasel-js/core';
import { invert, multiply, transformPoint, translate, type Affine } from '@weasel-js/geom';

/** A path's frame as a pose holds it: a turn, and the linear rest inside it. */
export interface PathFrame {
  rotation: number;
  transform: PoseLinear;
}

/** `m`'s linear part as a turn and the rest, `[p, 0, q, r]`: the x axis's angle, then what is left
 *  with that axis laid flat. Null where `m` has no inverse. */
export function pathFrameOf(m: Affine): PathFrame | null {
  const [a, b, c, d] = m;
  const p = Math.hypot(a, b);
  if (p === 0 || a * d - b * c === 0) return null;
  return { rotation: Math.atan2(b, a), transform: [p, 0, (a * c + b * d) / p, (a * d - b * c) / p] };
}

/**
 * The map from the document's coordinates into those a node stores `world` in, drawn under a
 * frame whose linear part is `m`'s (its move is not read): `world` taken back through it, then
 * moved so that the frame, about the center of the box it stores, draws `world` where it is.
 * Null where `m` has no inverse.
 */
export function storedFrameOf(world: Path, m: Affine): Affine | null {
  const linear: Affine = [m[0], m[1], m[2], m[3], 0, 0];
  const back = invert(linear);
  if (!back) return null;
  const b = boundsOfPath(transformPath(world, back));
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  const [x, y] = transformPoint(linear, cx, cy);
  return multiply(translate(x - cx, y - cy), back);
}
