import { multiply, transformPoint, boundsOfCoords, type Affine } from '@weasel-js/geom';
import { axisAlignedBounds, unionAabb } from 'core/geometry/unionBounds';
import { DRAWS_CHILDREN, DRAWS_SELF, drawnParts, type DrawnParts } from 'core/scene/drawnParts';
import { hiddenLayerIds, nodeGates } from 'core/scene/nodeGates';
import type { Node, NodeId, Scene } from 'core/scene/types';
import type { Bounds } from 'core/viewport/fitViewToBounds';
import { ownCopiesOf } from './copiesAbove';

/** What {@link sceneContentBounds} counts. */
export interface ContentBoundsOptions {
  /** Box only what these nodes draw, in every copy the containers above them draw. Default: the roots. */
  of?: readonly NodeId[];
  /** Which layers count. Default: those the scene shows. `boxOf` leaves the same ones out of a container's box. */
  layerDraws?: (layer: string) => boolean;
  /** What a container's children cover, with nothing of its own, on the layers that count: `contentBoxes` answers it
   *  beside `boxOf`. Default: the union of `boxOf` over them. */
  childrenBoxOf?: (id: NodeId) => Bounds | null;
}

/** The most composed copies a box is carried through one by one: a symmetry group's own, at its largest. */
const MAX_COMPOSED_COPIES = 4096;

/**
 * The world box everything `scene` draws covers: each shown root's box, and
 * the box of each shown container's children carried through every copy it
 * draws of them, so a group drawing copies (`copiesFromPose`, a symmetry
 * group's say) is framed with all of them. `null` when nothing is drawn. What zoom-to-fit and a
 * minimap frame. `opts.of` asks it of some nodes instead, which is what a selection's export frames.
 *
 * `boxOf` answers a node's world box, everything under it included and no copies, or null
 * for a node that draws nothing. `poseOf` is the pose a container's copies are
 * computed from, the one it is painted at; default its stored pose. Copies are
 * 2D affines, so this is the box in the scene's plane.
 *
 * Where nested containers' copies compose to more than 4,096, the box is carried one container at a time, which can
 * only answer a larger one.
 */
export function sceneContentBounds<TData, TLayer extends string, TPose>(
  scene: Scene<TData, TLayer, TPose>,
  boxOf: (id: NodeId) => Bounds | null,
  poseOf: (node: Node<TData, TLayer, TPose>) => TPose = (node) => node.pose,
  opts: ContentBoundsOptions = {},
): Bounds | null {
  const hiddenLayers = hiddenLayerIds(scene);
  const draws = opts.layerDraws ?? ((layer: string) => hiddenLayers === null || !hiddenLayers.has(layer));
  const gates = nodeGates(scene, draws);
  const levelOf = copyLevels(scene, poseOf);
  const parts: (Bounds | null)[] = [];

  /** The boxes of what a node with `own` parts draws: its own, or its children's where only they draw. */
  const boxes = (id: NodeId, own: DrawnParts, out: (Bounds | null)[]): void => {
    if ((own & DRAWS_SELF) !== 0) out.push(boxOf(id));
    else if ((own & DRAWS_CHILDREN) !== 0) boxesUnder(id, out);
  };
  const boxesUnder = (id: NodeId, out: (Bounds | null)[]): void => {
    if (opts.childrenBoxOf) { out.push(opts.childrenBoxOf(id)); return; }
    for (const c of scene.childrenOf(id)) {
      const child = scene.get(c);
      if (child) boxes(c, drawnParts(child, draws(child.layer)), out);
    }
  };
  /** What a container that draws its children draws of them again. */
  const addCopies = (node: Node<TData, TLayer, TPose>): void => {
    const level = levelOf(node.id);
    if (level === levelOf(node.parent)) return;
    const held: (Bounds | null)[] = [];
    boxesUnder(node.id, held);
    const box = unionAabb(held);
    if (box) carryThrough(box, level, parts);
  };
  /** {@link addCopies} for every container at or under a node that draws its children. */
  const addCopiesFrom = (node: Node<TData, TLayer, TPose>): void => {
    if (node.copiesFromPose) addCopies(node);
    for (const c of scene.childrenOf(node.id)) {
      const child = scene.get(c);
      if (child && (drawnParts(child, true) & DRAWS_CHILDREN) !== 0) addCopiesFrom(child);
    }
  };

  if (opts.of === undefined) {
    for (const id of scene.roots) boxes(id, gates.parts(id), parts);
    for (const node of scene.nodes.values()) {
      if (node.copiesFromPose && (gates.parts(node) & DRAWS_CHILDREN) !== 0) addCopies(node);
    }
    return unionAabb(parts);
  }
  for (const id of opts.of) {
    const node = scene.get(id);
    if (!node) continue;
    const own = gates.parts(node);
    const from = parts.length;
    boxes(id, own, parts);
    const above = levelOf(node.parent);
    if (above !== null) for (const b of parts.slice(from)) if (b) carryThrough(b, above, parts);
    if ((own & DRAWS_CHILDREN) !== 0) addCopiesFrom(node);
  }
  return unionAabb(parts);
}

/** The copies a container draws, with those of the containers above it that draw any. */
interface CopyLevel {
  readonly own: readonly Affine[];
  readonly up: CopyLevel | null;
  /** How many places what it holds is drawn at, the one it is authored at included. */
  readonly places: number;
  /** Every transform to one of those places, the identity first; worked out once asked for. */
  composed: readonly Affine[] | null;
}

/** The nearest container at or above an id that draws copies, its answers kept for one read. */
function copyLevels<TData, TLayer extends string, TPose>(
  scene: Scene<TData, TLayer, TPose>, poseOf: (node: Node<TData, TLayer, TPose>) => TPose,
): (id: NodeId | null) => CopyLevel | null {
  const known = new Map<NodeId, CopyLevel | null>();
  const levelOf = (id: NodeId | null): CopyLevel | null => {
    if (id === null) return null;
    const held = known.get(id);
    if (held !== undefined) return held;
    const node = scene.get(id);
    if (!node) return null;
    const up = levelOf(node.parent);
    const own = node.copiesFromPose ? ownCopiesOf<TPose>(node as never, poseOf(node)) : [];
    const level = own.length === 0 ? up : { own, up, places: (up?.places ?? 1) * (own.length + 1), composed: null };
    known.set(id, level);
    return level;
  };
  return levelOf;
}

const IDENTITY: Affine = [1, 0, 0, 1, 0, 0];

function composedOf(level: CopyLevel | null): readonly Affine[] {
  if (level === null) return [IDENTITY];
  // A copy at an outer level carries everything inside it, inner copies included.
  level.composed ??= composedOf(level.up).flatMap((m) => [m, ...level.own.map((c) => multiply(m, c))]);
  return level.composed;
}

/** Add to `out` the box `b`, held at `level`, covers everywhere it is drawn but as authored. */
function carryThrough(b: Bounds, level: CopyLevel | null, out: (Bounds | null)[]): void {
  if (level === null) return;
  if (level.places - 1 <= MAX_COMPOSED_COPIES) {
    const composed = composedOf(level);
    for (let i = 1; i < composed.length; i++) out.push(carriedBounds(b, composed[i]!));
    return;
  }
  let box: Bounds | null = b;
  for (let at: CopyLevel | null = level; at !== null && box !== null; at = at.up) {
    const held: Bounds = box;
    box = unionAabb([held, ...at.own.map((m) => carriedBounds(held, m))]);
  }
  out.push(box);
}

/** The axis-aligned box `b` covers once carried through `m`: where a copy drawn under `m` lands. */
export function carriedBounds(b: Bounds, m: Affine): Bounds | null {
  const { x, y, width, height } = axisAlignedBounds(b);
  const coords: number[] = [];
  for (const [px, py] of [[x, y], [x + width, y], [x, y + height], [x + width, y + height]] as const) {
    coords.push(...transformPoint(m, px, py));
  }
  const box = boundsOfCoords(coords);
  return box && { x: box[0], y: box[1], width: box[2] - box[0], height: box[3] - box[1] };
}
