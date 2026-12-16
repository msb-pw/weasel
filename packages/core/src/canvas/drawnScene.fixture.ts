/**
 * Scenes for holding every reader of a scene to the painter: the boxes of `pbt.fixture.ts` with what decides
 * whether, where and how often a node is drawn added to them. Every mark is a filled box with no stroke, and
 * every copy is a move with a quarter turn, so a drawn box stays a box. Test-only.
 *
 * A node's fill names it (see {@link colorOf}), so what any reader wrote can be traced back to the node.
 */
import fc from 'fast-check';
import type { Affine, Rect } from '@weasel-js/geom';
import type { DrawCommand } from '@weasel-js/renderer';
import { IDENTITY_POSE_COMPOSITION, RECT_POSE_COMPOSITION } from 'core/scene/composePose';
import { OUTPUT_GRID_KEY } from 'core/scene/outputGrid';
import { createScene } from 'core/scene/scene';
import type { NodeLod } from 'core/scene/nodeLod';
import type { Node, Scene } from 'core/scene/types';
import type { View } from 'core/viewport/view';
import { defaultDrawOne } from './defaultDrawOne';
import type { NodePaintCtx } from './nodeShapeTypes';
import { overChildren } from './overChildren';
import { LAYERS, clipBox, intBox, nodeIdOf, nodeSpec, rare, resolveParents, type LayerId, type LayerSpec, type NodeSpec } from './pbt.fixture';

/** One copy: a turn of `turn` quarters about the container's corner, then a move. */
export interface CopySpec { turn: 0 | 1 | 2 | 3; dx: number; dy: number }

export interface DrawnLayerSpec extends LayerSpec { annotation: boolean; parallax: { pan: number; anchor: { x: number; y: number } } | null }

/** A node of a drawn scene. `group` says it can hold children: as a group, or with `consumes` as a mark
 *  that draws itself in place of them. `pose` is local where the scene composes. */
export interface DrawnNodeSpec extends NodeSpec {
  consumes: boolean;
  copies: CopySpec[];
  /** Paint over its children, as a label is. */
  badge: boolean;
  /** A group that paints no box of its own. */
  bare: boolean;
  /** Draws nothing under `none` px, its box under `box`, and in full from there up. */
  lod: { none: number; box: number } | null;
  poseOverride: Rect | null;
  dataOverride: boolean;
}

/** A generated scene, and the view it is asked through. */
export interface DrawnSpec {
  layers: DrawnLayerSpec[];
  nodes: DrawnNodeSpec[];
  /** Children are stored in their parent's frame. */
  composes: boolean;
  /** The scene draws on an output grid, {@link GRID_SHIFT} off the stored pose. */
  grid: boolean;
  view: View;
}

/** How far the output grid draws a node from its stored pose. */
export const GRID_SHIFT = 1 / 64;

const copySpec: fc.Arbitrary<CopySpec> = fc.record({
  turn: fc.constantFrom(0 as const, 1 as const, 2 as const, 3 as const),
  dx: fc.integer({ min: -150, max: 150 }).map((n) => (n === 0 ? 7 : n)),
  dy: fc.integer({ min: -150, max: 150 }),
});

const some = (oneIn: number) => fc.integer({ min: 1, max: oneIn }).map((n) => n === oneIn);
/** `of` one time in `oneIn`, else null. */
const one = <T>(oneIn: number, of: fc.Arbitrary<T>): fc.Arbitrary<T | null> => fc.tuple(some(oneIn), of).map(([on, v]) => (on ? v : null));

const drawnNode: fc.Arbitrary<DrawnNodeSpec> = fc.tuple(nodeSpec, fc.record({
  holds: some(3),
  consumes: some(5),
  copies: fc.oneof({ weight: 2, arbitrary: fc.constant<CopySpec[]>([]) }, { weight: 1, arbitrary: fc.array(copySpec, { minLength: 1, maxLength: 2 }) }),
  badge: some(4),
  bare: some(3),
  lod: one(4, fc.record({ none: fc.integer({ min: 0, max: 30 }), box: fc.integer({ min: 31, max: 120 }) })),
  poseOverride: one(6, intBox),
  dataOverride: some(6),
})).map(([n, { holds, ...more }]) => {
  const group = n.group || holds;
  return {
    ...n, ...more, group,
    consumes: group && more.consumes,
    copies: group ? more.copies : [],
    bare: group && !more.consumes && more.bare,
    badge: group && more.badge,
  };
});

/** A scene with every feature that decides what is drawn, and the view it is asked through. */
export const drawnSpec: fc.Arbitrary<DrawnSpec> = fc.record({
  layers: fc.tuple(...LAYERS.map((id) => fc.record({
    id: fc.constant(id),
    visible: some(6).map((hidden) => !hidden),
    locked: rare,
    annotation: some(8),
    parallax: fc.tuple(some(6), fc.integer({ min: -50, max: 50 }), fc.integer({ min: -50, max: 50 }))
      .map(([on, x, y]) => (on ? { pan: 0.5, anchor: { x, y } } : null)),
  }))).map((ls) => [...ls]),
  nodes: fc.array(drawnNode, { minLength: 2, maxLength: 14 }).map(resolveParents),
  composes: fc.boolean(),
  grid: some(4),
  view: fc.record({
    x: fc.integer({ min: -100, max: 100 }), y: fc.integer({ min: -100, max: 100 }), scale: fc.constantFrom(0.5, 1, 2).map((k) => ({ x: k, y: k })),
  }),
});

/** What a scene can do to a node's drawing, each of which {@link without} takes back out. */
export const FEATURES = [
  'hidden', 'hiddenLayers', 'strays', 'consumes', 'copies', 'clips', 'lod', 'faded', 'poseOverrides', 'dataOverrides',
  'parallax', 'composes', 'grid', 'badges', 'boxes', 'bare', 'annotations',
] as const;
export type Feature = (typeof FEATURES)[number];

const nodeEdits: Partial<Record<Feature, (n: DrawnNodeSpec) => DrawnNodeSpec>> = {
  hidden: (n) => ({ ...n, hidden: false }),
  consumes: (n) => ({ ...n, consumes: false }),
  copies: (n) => ({ ...n, copies: [] }),
  clips: (n) => ({ ...n, clip: false }),
  lod: (n) => ({ ...n, lod: null }),
  faded: (n) => ({ ...n, faded: false }),
  poseOverrides: (n) => ({ ...n, poseOverride: null }),
  dataOverrides: (n) => ({ ...n, dataOverride: false }),
  badges: (n) => ({ ...n, badge: false }),
  boxes: (n) => ({ ...n, bare: n.group && !n.consumes }),
  bare: (n) => ({ ...n, bare: false }),
};

/** `spec` with `features` taken out: `'strays'` puts each child of a node whose layer is not exported on that
 *  layer too; `'annotations'` hides an annotation layer, as an export does. */
export function without(spec: DrawnSpec, ...features: readonly Feature[]): DrawnSpec {
  return features.reduce((s, f): DrawnSpec => {
    const edit = nodeEdits[f];
    if (edit) return { ...s, nodes: s.nodes.map(edit) };
    switch (f) {
      case 'hiddenLayers': return { ...s, layers: s.layers.map((l) => ({ ...l, visible: true })) };
      case 'annotations': return { ...s, layers: s.layers.map((l) => ({ ...l, visible: l.visible && !l.annotation })) };
      case 'parallax': return { ...s, layers: s.layers.map((l) => ({ ...l, parallax: null })) };
      case 'composes': return { ...s, composes: false };
      case 'grid': return { ...s, grid: false };
      case 'strays': {
        const nodes: DrawnNodeSpec[] = [];
        for (const n of s.nodes) {
          const p = n.parent === null ? undefined : nodes[n.parent]!;
          const l = p && s.layers.find((x) => x.id === p.layer)!;
          nodes.push(p && l && (!l.visible || l.annotation) ? { ...n, layer: p.layer } : n);
        }
        return { ...s, nodes };
      }
      default: return s;
    }
  }, spec);
}

/** What a fill says it is: a node's own paint, its paint over its children, or the box of a group that
 *  paints none, which {@link drawMarked} draws so a test can see where the group is. */
export const PARTS = ['self', 'over', 'frame'] as const;
export type Part = (typeof PARTS)[number];

const hex = (n: number) => n.toString(16).padStart(2, '0');

/** The fill of node `i`'s `part`; `shown` for the data an override shows it with. */
export const colorOf = (i: number, part: Part = 'self', shown = false): string => `#${shown ? '01' : '00'}${hex(PARTS.indexOf(part))}${hex(i + 1)}`;

/** The node, part and data a {@link colorOf} names, or null for a color that names none. */
export function nodeOfColor(color: unknown): { i: number; part: Part; shown: boolean } | null {
  const m = typeof color === 'string' ? /^#(0[01])(0[012])([0-9a-f]{2})$/i.exec(color) : null;
  return m ? { shown: m[1] === '01', part: PARTS[Number(m[2])]!, i: parseInt(m[3]!, 16) - 1 } : null;
}

export interface DrawnData {
  shape?: 'rect';
  fill: { paint: { kind: 'solid'; color: string } };
  background?: { paint: { kind: 'solid'; color: string } };
  i: number;
  badge: boolean;
  bare: boolean;
  copies: CopySpec[];
}
/** The scene {@link buildDrawnScene} makes. */
export type DrawnScene = Scene<DrawnData, LayerId, Rect>;
export type DrawnNode = Node<DrawnData, LayerId, Rect>;

const solid = (color: string) => ({ paint: { kind: 'solid' as const, color } });

export const dataOf = (n: DrawnNodeSpec, i: number, shown = false): DrawnData => {
  const fill = solid(colorOf(i, 'self', shown));
  return {
    ...(n.group && !n.consumes ? {} : { shape: 'rect' as const }),
    fill, ...(n.group && !n.consumes && !n.bare ? { background: fill } : {}),
    i, badge: n.badge, bare: n.bare, copies: n.copies,
  };
};

const QUARTERS = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]] as const;

/** The transform of copy `c` of a container at `pose`. */
export function copyAt(c: CopySpec, pose: Rect): Affine {
  const [a, b, cc, d] = QUARTERS[c.turn];
  return [a, b, cc, d, pose.x + c.dx - (a * pose.x + cc * pose.y), pose.y + c.dy - (b * pose.x + d * pose.y)];
}

const clipFromPose = (p: Rect) => ({ kind: 'rect' as const, ...clipBox(p) });
const copiesFromPose = (pose: Rect, node: { data: DrawnData }) => node.data.copies.map((c) => copyAt(c, pose));

/** The functions a drawn scene's nodes carry, by key: what a copy of it in a worker resolves them against. */
export const drawnSceneOptions = {
  registry: { clipFromPose: { box: clipFromPose }, copiesFromPose: { copies: copiesFromPose } },
  quantize: { drawn: ({ pose }: { pose: Rect }) => ({ ...pose, x: pose.x + GRID_SHIFT, y: pose.y + GRID_SHIFT }) },
};

const lodOf = (l: NonNullable<DrawnNodeSpec['lod']>): NodeLod => [{ as: 'none', fromPx: 0 }, { as: 'box', fromPx: l.none }, { as: 'full', fromPx: l.box }];

/** The scene `spec` describes. */
export function buildDrawnScene(spec: DrawnSpec): DrawnScene {
  const scene = createScene<DrawnData, LayerId, Rect>({
    systemLayers: spec.layers.map((l) => ({ id: l.id, annotation: l.annotation, ...(l.parallax ? { parallax: l.parallax } : {}) })),
    composition: (spec.composes ? RECT_POSE_COMPOSITION : IDENTITY_POSE_COMPOSITION) as never,
    ...(drawnSceneOptions as object),
    initial: spec.nodes.map((n, i) => ({
      id: nodeIdOf(i),
      kind: n.group && !n.consumes ? 'group' : 'mark',
      layer: n.layer,
      pose: n.pose,
      data: dataOf(n, i),
      ...(n.parent !== null ? { parent: nodeIdOf(n.parent) } : {}),
      ...(n.unpickable ? { pickable: false } : {}),
      ...(n.group && n.clip ? { clipFromPose } : {}),
      ...(n.copies.length > 0 ? { copiesFromPose } : {}),
      ...(n.consumes ? { consumesChildren: true } : {}),
      ...(n.lod ? { lod: lodOf(n.lod) } : {}),
    })) as never,
  });
  if (spec.grid) scene.doc.set(OUTPUT_GRID_KEY, { pitch: 1 / 16, origin: { x: 0, y: 0 } });
  // Flags after every add: a lock refuses the edits that follow it.
  spec.nodes.forEach((n, i) => {
    if (n.hidden) scene.setHidden(nodeIdOf(i), true);
    if (n.faded || n.poseOverride || n.dataOverride) {
      scene.overrides.set(nodeIdOf(i), {
        ...(n.faded ? { alpha: 0 } : {}),
        ...(n.poseOverride ? { pose: n.poseOverride } : {}),
        ...(n.dataOverride ? { data: () => dataOf(n, i, true) } : {}),
      } as never);
    }
  });
  spec.nodes.forEach((n, i) => { if (n.locked) scene.setLocked(nodeIdOf(i), true); });
  for (const l of spec.layers) {
    if (!l.visible) scene.setLayerVisible(l.id, false);
    if (l.locked) scene.setLayerLocked(l.id, true);
  }
  scene.overrides.commit();
  return scene;
}

const filled = (pose: Rect, color: string): DrawCommand =>
  ({ kind: 'path', path: { kind: 'rect', x: pose.x, y: pose.y, width: pose.width, height: pose.height }, fill: solid(color) }) as DrawCommand;

/** The kit's painter, with a `badge`'s paint over the children and a bare group's box made visible. */
export function drawMarked(node: DrawnNode, pose: Rect, view: View, ctx?: NodePaintCtx): DrawCommand[] {
  const own = defaultDrawOne(node, pose, view, ctx);
  if (ctx?.rung !== undefined && ctx.rung !== 'full') return own;
  const { i, badge, bare, fill } = node.data;
  const shown = nodeOfColor(fill.paint.color)!.shown;
  return [
    ...own,
    ...(bare ? [filled(pose, colorOf(i, 'frame', shown))] : []),
    ...(badge ? [overChildren([filled(pose, colorOf(i, 'over', shown))])] : []),
  ];
}
