import { describe, expect, it, vi } from 'vitest';
import { dropOf } from './strategies/testing/drops';
import { asNodeId, createScene, sceneKeyOf, type LayoutStrategy, type RectPose } from '@weasel-js/core';
import { createPerContainerStrategy } from './perContainer';
import { nearestSnap } from './snaps';
import { freeform } from './strategies/freeform';
import { pack } from './strategies/pack';

type P = { x: number; y: number };

const box = (id: string) => ({ id, bounds: { x: 0, y: 0, width: 100, height: 100 } });
const dragged = { id: 'd', originPose: { x: 0, y: 0 }, pose: { x: 5, y: 5 }, sourceContainerId: null };

/** A strategy that remembers how often it arranged, which a pure one cannot. */
function counting(): LayoutStrategy<P> & { runs: number } {
  const base = freeform<P>();
  const self = {
    ...base,
    runs: 0,
    childPoses(_container: Parameters<typeof base.childPoses>[0], children: Parameters<typeof base.childPoses>[1]) {
      self.runs++;
      return new Map(children.map((c) => [c.id, { x: self.runs, y: 0 }]));
    },
  };
  return self;
}

describe('createPerContainerStrategy', () => {
  it('builds one strategy per container and keeps its state apart', () => {
    const factory = vi.fn((_container: { id: string }) => counting());
    const layout = createPerContainerStrategy<P>(factory, { snap: nearestSnap() });
    const kids = [{ id: 'k', pose: { x: 0, y: 0 } }];
    layout.childPoses(box('A'), kids);
    layout.childPoses(box('A'), kids);
    expect(layout.childPoses(box('A'), kids).get('k')).toEqual({ x: 3, y: 0 });
    expect(layout.childPoses(box('B'), kids).get('k')).toEqual({ x: 1, y: 0 });
    expect(factory).toHaveBeenCalledTimes(2);
    expect(factory.mock.calls.map(([c]) => c.id)).toEqual(['A', 'B']);
  });

  it('hands on the bounds a self-sizing strategy fits its container to', () => {
    type R = { x: number; y: number; width: number; height: number };
    const layout = createPerContainerStrategy<R>(() => pack<R>({ overflow: 'grow' }), { snap: nearestSnap() });
    const kids = [{ id: 'k', pose: { x: 0, y: 0, width: 50, height: 40 } }];
    expect(layout.fit!(box('A'), kids).bounds).toEqual({ x: 0, y: 0, width: 100, height: 40 });
  });

  it('starts a container over once it is forgotten', () => {
    const layout = createPerContainerStrategy<P>(() => counting(), { snap: nearestSnap() });
    const kids = [{ id: 'k', pose: { x: 0, y: 0 } }];
    layout.childPoses(box('A'), kids);
    layout.forget('A');
    expect(layout.childPoses(box('A'), kids).get('k')).toEqual({ x: 1, y: 0 });
  });

  it('drops the container used longest ago past max', () => {
    const factory = vi.fn(() => counting());
    const layout = createPerContainerStrategy<P>(factory, { snap: nearestSnap(), max: 2 });
    layout.childPoses(box('A'), []);
    layout.childPoses(box('B'), []);
    layout.childPoses(box('A'), []);
    layout.childPoses(box('C'), []);
    layout.childPoses(box('A'), []);
    expect(factory).toHaveBeenCalledTimes(3);
    layout.childPoses(box('B'), []);
    expect(factory).toHaveBeenCalledTimes(4);
  });

  it('answers for a method the built strategy leaves out the way its absence would', () => {
    const layout = createPerContainerStrategy<P>(() => counting(), { snap: nearestSnap() });
    const kids = [{ id: 'k', pose: { x: 0, y: 0 } }];
    expect(layout.arrive!(box('A'), kids, new Set(['k']))).toBeUndefined();
    expect(layout.depart!(box('A'), kids, new Set(['gone']))).toBeUndefined();
    expect(layout.acceptsDrop!(box('A'), dropOf(dragged))).toBe(true);
    expect(layout.dropRegion!(box('A'))).toBeNull();
    expect(layout.contentExtent!(box('A'), kids)).toEqual(box('A').bounds);
    expect(layout.releaseDrop!(box('A'), kids, dragged)).toBeNull();
  });

  it('passes the optional methods a built strategy has through to it', () => {
    const layout = createPerContainerStrategy<P>(
      (container) => ({ ...freeform<P>(), acceptsDrop: () => container.id === 'open', arrive: () => null }),
      { snap: nearestSnap() },
    );
    expect(layout.acceptsDrop!(box('open'), dropOf(dragged))).toBe(true);
    expect(layout.acceptsDrop!(box('shut'), dropOf(dragged))).toBe(false);
    expect(layout.arrive!(box('open'), [], new Set())).toBeNull();
  });

  it('arranges a replacement once, as the strategy it built would, when that strategy has only fit', () => {
    const seen: string[][] = [];
    const fitOnly = (): LayoutStrategy<RectPose> => ({
      ...freeform<RectPose>(),
      fit(container, children) {
        seen.push(children.map((c) => c.id));
        return { poses: new Map(), bounds: { ...container.bounds, height: 10 * children.length } };
      },
    });
    const scene = createScene<null, 'l', RectPose>({ systemLayers: [{ id: 'l' }] });
    const tray = scene.add({
      kind: 'group', layer: 'l', data: null, pose: { x: 0, y: 0, width: 100, height: 0 },
      layout: createPerContainerStrategy(fitOnly, { snap: nearestSnap() }),
    });
    const leaf = (y: number) => ({ kind: 'mark' as const, layer: 'l' as const, data: null, pose: { x: 0, y, width: 10, height: 10 }, parent: tray });
    const a = scene.add(leaf(0));
    scene.add(leaf(10));
    seen.length = 0;
    scene.batch('replace', () => {
      scene.remove(a);
      scene.add(leaf(20));
    });
    expect(seen.map((ids) => ids.length)).toEqual([2]);
    expect(scene.get(tray)!.pose.height).toBe(20);
  });

  it('keeps the same container id in two scenes apart, and forgets one scene\'s or every scene\'s', () => {
    const factory = vi.fn(() => counting());
    const layout = createPerContainerStrategy<P>(factory, { snap: nearestSnap() });
    const kids = [{ id: 'k', pose: { x: 0, y: 0 } }];
    const one = { ...box('tray'), sceneKey: {} };
    const two = { ...box('tray'), sceneKey: {} };
    layout.childPoses(one, kids);
    expect(layout.childPoses(two, kids).get('k')).toEqual({ x: 1, y: 0 });
    expect(layout.childPoses(one, kids).get('k')).toEqual({ x: 2, y: 0 });
    layout.forget('tray', one.sceneKey);
    expect(layout.childPoses(one, kids).get('k')).toEqual({ x: 1, y: 0 });
    expect(layout.childPoses(two, kids).get('k')).toEqual({ x: 2, y: 0 });
    layout.forget('tray');
    expect(layout.childPoses(one, kids).get('k')).toEqual({ x: 1, y: 0 });
    expect(layout.childPoses(two, kids).get('k')).toEqual({ x: 1, y: 0 });
    expect(factory).toHaveBeenCalledTimes(5);
  });

  it('builds a strategy for each scene\'s container when one value serves two scenes', () => {
    type Settings = { gap: number };
    const spaced = createPerContainerStrategy<RectPose>((container) => {
      const { gap } = container.node!.data as Settings;
      return {
        ...freeform<RectPose>(),
        childPoses: (c, children) => new Map(children.map((k, i) => [k.id, { ...k.pose, x: c.bounds.x + i * gap }])),
      };
    }, { snap: nearestSnap() });
    const sceneWith = (gap: number) => {
      const scene = createScene<Settings | null, 'l', RectPose>({ systemLayers: [{ id: 'l' }] });
      scene.add({ id: asNodeId('tray'), kind: 'group', layer: 'l', data: { gap }, pose: { x: 0, y: 0, width: 100, height: 10 }, layout: spaced });
      const a = scene.add({ kind: 'mark', layer: 'l', data: null, pose: { x: 0, y: 0, width: 5, height: 5 }, parent: asNodeId('tray') });
      const b = scene.add({ kind: 'mark', layer: 'l', data: null, pose: { x: 0, y: 0, width: 5, height: 5 }, parent: asNodeId('tray') });
      return { scene, a, b };
    };
    const first = sceneWith(10);
    const second = sceneWith(30);
    expect(first.scene.get(first.b)!.pose.x).toBe(10);
    expect(second.scene.get(second.b)!.pose.x).toBe(30);
    expect(sceneKeyOf(first.scene)).not.toBe(sceneKeyOf(second.scene));
    expect(sceneKeyOf(first.scene)).toBe(sceneKeyOf(first.scene));
  });
});
