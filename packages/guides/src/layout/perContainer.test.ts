import { describe, expect, it, vi } from 'vitest';
import { dropOf } from './strategies/testing/drops';
import { createScene, type LayoutStrategy, type RectPose } from '@weasel-js/core';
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
});
