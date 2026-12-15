/**
 * A group's `transform` carried down onto what it holds, the way `parseSvg`
 * collapses one at parse time: a path's geometry and paints go through it, a
 * text or image box is placed by it, and a clip moves with its group. A
 * stroked path under a skew or an uneven scale keeps it as a frame instead
 * (`framedPath`), since its stroke is drawn before the transform stretches it.
 */
import { boundsOfPath, poseFrameOf, transformPath, type PoseLinear } from '@weasel-js/core';
import { placeNode } from './placeBox';
import { placeTextNode } from './readText';
import { isNonUniform, paintThroughMatrix, strokeThroughMatrix } from './paintThroughMatrix';
import { pathFrameOf, storedFrameOf } from './framedPath';
import { isIdentity, multiply } from './transform';
import { IDENTITY_MATRIX, type Matrix, type SvgNode, type SvgPathNode } from './types';

/** A path the bake left in a frame of its own: drawn under `transform`, inside its `rotation`,
 *  about the center of its box, as a pose with those fields draws it. */
export type FramedPathNode = SvgPathNode & { transform?: PoseLinear };

const quiet = (): void => {};

function bake(n: SvgNode, m: Matrix): SvgNode {
  if (n.kind === 'group') {
    const { transform, ...rest } = n;
    const own = transform ? multiply(m, transform) : m;
    if (isIdentity(own)) return { ...rest, children: n.children.map((c) => bake(c, own)) };
    return {
      ...rest,
      children: n.children.map((c) => bake(c, own)),
      ...(n.clip ? { clip: transformPath(n.clip, own) } : {}),
      ...(n.fill ? { fill: paintThroughMatrix(n.fill, own) } : {}),
      ...(n.stroke ? { stroke: strokeThroughMatrix(n.stroke, own) } : {}),
    };
  }
  if (isIdentity(m)) return n;
  if (n.kind === 'path') {
    const { rotation, ...rest } = n;
    const box = boundsOfPath(n.path);
    const turn = rotation ? poseFrameOf({ x: box.x, y: box.y, width: box.width, height: box.height, rotation }) : null;
    const whole = turn ? multiply(m, turn) : m;
    const framed = n.stroke && !n.unbaked && isNonUniform(whole) ? inFrame(rest, whole) : null;
    if (framed) return framed;
    return {
      ...rest,
      path: transformPath(n.path, whole),
      fill: paintThroughMatrix(n.fill, whole, undefined, () => box),
      ...(n.stroke ? { stroke: strokeThroughMatrix(n.stroke, whole, undefined, () => box) } : {}),
    };
  }
  const frame = poseFrameOf(n);
  const whole = frame ? multiply(m, frame) : m;
  if (n.kind === 'text') {
    const { rotation: _r, transform: _t, ...placed } = n;
    placeTextNode(placed, whole, quiet);
    return placed;
  }
  const { rotation: _r, transform: _t, ...placed } = n;
  placeNode(placed, 'image', whole, true, quiet);
  return placed;
}

/** `n` kept in the frame `whole` draws it in: its geometry and paints only moved, its stroke
 *  as it is, and a stroke it took from its group held as its own, since the group's is baked.
 *  Null where `whole` has no inverse. */
function inFrame(n: Omit<SvgPathNode, 'rotation'>, whole: Matrix): FramedPathNode | null {
  const frame = pathFrameOf(whole);
  const back = frame && storedFrameOf(transformPath(n.path, whole), whole);
  if (!frame || !back) return null;
  const to = multiply(back, whole);
  const box = boundsOfPath(n.path);
  const { inherits, ...own } = n;
  return {
    ...own,
    ...(inherits?.fill ? { inherits: { fill: true } } : {}),
    path: transformPath(n.path, to),
    fill: paintThroughMatrix(n.fill, to, undefined, () => box),
    stroke: strokeThroughMatrix(n.stroke!, to, undefined, () => box),
    ...(Math.abs(frame.rotation) > 1e-12 ? { rotation: frame.rotation } : {}),
    transform: frame.transform,
  };
}

/** `nodes` with every group `transform` baked into what lies under it. */
export function withTransformsBaked(nodes: readonly SvgNode[]): SvgNode[] {
  return nodes.map((n) => bake(n, IDENTITY_MATRIX));
}
