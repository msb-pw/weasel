import { describe, expect, it, vi } from 'vitest';
import type { DrawCommand, GroupDrawCommand } from '@weasel-js/renderer';
import { createScene } from 'core/scene/scene';
import type { Node, RectPose } from 'core/scene/types';
import { ghostCommands, sceneGhostCtx, type GhostNode } from './ghostTree';
import { createLodState } from './lod/lodState';
import { wireSceneSlotToScene } from './sceneSlotWiring';

type N = Node<null, 'back' | 'front', RectPose>;
const VIEW = { x: 0, y: 0, scale: { x: 1, y: 1 } };
const box = (width: number): RectPose => ({ x: 0, y: 0, width, height: 10 });

const drawOne = vi.fn((node: { id: string }, _pose: RectPose, _view: unknown, ctx?: { rung?: string }): DrawCommand[] => [{
  kind: 'path', path: { kind: 'rect', x: 0, y: 0, width: 1, height: 1 }, fill: { paint: { color: `${node.id}:${ctx?.rung ?? 'only'}` } },
}]);

const groupsIn = (cmds: readonly DrawCommand[]): GroupDrawCommand[] =>
  cmds.flatMap((c) => (c.kind === 'group' ? [c as GroupDrawCommand, ...groupsIn((c as GroupDrawCommand).children)] : []));
const paintsIn = (cmds: readonly DrawCommand[]): string[] => cmds.flatMap((c) =>
  (c.kind === 'group' ? paintsIn((c as GroupDrawCommand).children) : [(c as unknown as { fill: { paint: { color: string } } }).fill.paint.color]));

/** A group on `back`, drawn as its box below 20 px, holding a mark on `front`. */
function scenario() {
  const scene = createScene<null, 'back' | 'front', RectPose>({ systemLayers: [{ id: 'back' }, { id: 'front' }] });
  const g = scene.add({ kind: 'group', layer: 'back', pose: box(100), data: null, lod: [{ as: 'box', fromPx: 0 }, { as: 'full', fromPx: 20 }] } as never);
  const k = scene.add({ kind: 'mark', layer: 'front', pose: box(5), data: null, parent: g });
  const lodState = createLodState();
  const slot = wireSceneSlotToScene({ drawOne: drawOne as never }, scene, undefined, undefined, lodState);
  const ghost = (width: number): GhostNode<N, RectPose> => ({
    node: scene.get(g)!, pose: box(width), children: [{ node: scene.get(k)!, pose: box(5), children: [] }],
  });
  const drawAll = (roots: GhostNode<N, RectPose>[]) => ghostCommands(roots, slot, sceneGhostCtx(scene, slot, { data: undefined, view: VIEW, dpr: 1 }, () => []));
  return { g, k, lodState, ghost, drawAll, draw: (width: number) => drawAll([ghost(width)]) };
}

describe('ghostCommands', () => {
  it('stacks a ghost by scene layer, as the scene does', () => {
    const { g, k, ghost, drawAll } = scenario();
    const { children: [mark], ...group } = ghost(100);
    const out = drawAll([mark!, { ...group, children: [] }]);
    expect(out).toHaveLength(2);
    expect(paintsIn(out)).toEqual([`${g}:full`, `${k}:only`]);
  });

  it('gives nothing it draws a pick id', () => {
    expect(groupsIn(scenario().draw(100)).some((c) => c.pickId !== undefined)).toBe(false);
  });

  it('keeps the rung the view last drew a node at, and records none', () => {
    const { g, lodState, draw } = scenario();
    // Just past the threshold: in full afresh, and still a box for a view that last drew it as one.
    expect(paintsIn(draw(20.5))).toContain(`${g}:full`);
    const walk = lodState.begin('scene:back');
    walk.record(g, { rung: 'box', skip: true });
    walk.end();
    expect(paintsIn(draw(20.5))).toEqual([`${g}:box`]);
    draw(100);
    expect(lodState.rungOf(g)).toBe('box');
    expect(lodState.size()).toBe(1);
  });
});
