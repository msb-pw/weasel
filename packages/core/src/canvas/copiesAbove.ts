/**
 * The copies a container draws of its children. Where they go: the clips above the container, then the copy, then the
 * container's own clip (`ownClipOf`), then the children. The container's own paint is never copied, unless a rung that
 * skips children draws it in their place (`DRAWS_STAND_IN`). The painter computes clip and copies from the pose it draws the container
 * at, and picks from the stored one.
 *
 * A copy is an `Affine`: it places paint in the scene's plane, which a 3D host has none of.
 */
import { mat3, multiply, type Affine } from '@weasel-js/geom';
import type { DrawCommand } from '@weasel-js/renderer';
import type { CopiesFromPoseFn, Node, NodeId, Scene } from 'core/scene/types';

/** What a node's copies are read from. */
export interface CopyBearing<TPose> { copiesFromPose?: CopiesFromPoseFn<TPose> }

const NONE: readonly Affine[] = [];

/** The copies `node` draws of its children, painted at `pose`; empty for none. */
export function ownCopiesOf<TPose>(node: CopyBearing<TPose>, pose: TPose): readonly Affine[] {
  return typeof node.copiesFromPose === 'function' ? node.copiesFromPose(pose, node as never) ?? NONE : NONE;
}

/**
 * Every transform content placed in `container` is drawn under besides as
 * authored: the `copiesFromPose` of the container and of each container above
 * it, composed outermost first, the identity left out. Empty for the top of
 * the tree, or when nothing there draws copies. `poseOf` is the pose a
 * container is painted at, which is what its copies are computed from.
 */
export function copiesWithin<TData, TLayer extends string, TPose>(
  scene: Scene<TData, TLayer, TPose>,
  container: NodeId | null,
  poseOf: (node: Node<TData, TLayer, TPose>) => TPose,
): Affine[] {
  if (container === null || scene.get(container) === undefined) return [];
  let all: Affine[] = [[1, 0, 0, 1, 0, 0]];
  for (const aid of [container, ...scene.ancestorsOf(container)].reverse()) {
    const a = scene.get(aid);
    if (!a?.copiesFromPose) continue;
    const copies = ownCopiesOf(a as CopyBearing<TPose>, poseOf(a));
    if (copies.length === 0) continue;
    // A copy at an outer level carries everything inside it, inner copies included.
    all = all.flatMap((m) => [m, ...copies.map((c) => multiply(m, c))]);
  }
  return all.slice(1);
}

/** Every transform the ancestors of `id` draw it under; see {@link copiesWithin}. */
export function copiesAbove<TData, TLayer extends string, TPose>(
  scene: Scene<TData, TLayer, TPose>,
  id: NodeId,
  poseOf: (node: Node<TData, TLayer, TPose>) => TPose,
): Affine[] {
  return copiesWithin(scene, scene.get(id)?.parent ?? null, poseOf);
}

/** `content` once under each of `copies`, as a container draws its copies of what it holds. */
export function contentUnderCopies(copies: readonly Affine[], content: DrawCommand[]): DrawCommand[] {
  return copies.map((m) => ({ kind: 'group', transform: mat3.fromAffine(m), children: content }));
}
