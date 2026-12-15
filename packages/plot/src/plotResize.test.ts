import { createScene, type InvocationCtx, type NodeId, type OngoingHandle, type RectPose } from '@weasel-js/core';
import { resizeAction } from '@weasel-js/editing';
import { describe, expect, it } from 'vitest';
import { createPlotEditingContribution } from './editing/createPlotEditingContribution';
import { compilePlot } from './plotData';
import { plotSpecs, type PlotSceneData, type PlotSpec } from './plotScene';
import { PLOT_THEME } from './theme';
import type { XyChartData } from './xychart/types';

const measure = (text: string) => ({ width: text.length * 7, height: 14 });
const DATA: XyChartData = {
  kind: 'xychart', x: { kind: 'band', categories: ['a', 'b'] }, y: { min: 0, max: 10 }, series: [{ kind: 'bar', values: [4, 6] }],
};

function setup() {
  const scene = createScene<PlotSceneData, 'main', RectPose>({ systemLayers: [{ id: 'main' }] });
  for (const spec of plotSpecs(DATA, { id: 'p', box: { x: 0, y: 0, width: 400, height: 300 }, measure })) scene.add(spec as PlotSpec);
  const transformFollowers = createPlotEditingContribution({ scene: scene as never, measure }).deps?.transformFollowers?.(() => undefined);
  // A corner handle dragged from the root's corner to `to`: the bottom-right one, or the top-left, which moves the
  // root's origin and so the frame its marks are stored in.
  const corner = (topLeft: boolean) => {
    const from = topLeft ? { x: 0, y: 0 } : { x: 400, y: 300 };
    const ctx = (to: { x: number; y: number }) => ({
      world: to, screen: to, modifiers: { alt: false, ctrl: false, meta: false, shift: false },
      deps: { operands: { get: () => ['p' as NodeId] }, scene, transformFollowers },
      drag: {
        start: from, current: to, delta: { x: to.x - from.x, y: to.y - from.y },
        affordance: topLeft
          ? { kind: 'handle:top-left', targetIds: ['p'], anchor: { x: 'max', y: 'max' } }
          : { kind: 'handle:bottom-right', targetIds: ['p'], anchor: { x: 'min', y: 'min' } },
      },
    }) as unknown as InvocationCtx;
    const start = () => (resizeAction.invoker as { start(c: InvocationCtx, p: unknown): OngoingHandle }).start(ctx(from), undefined);
    return { ctx, start };
  };
  return { scene, ...corner(false), topLeft: corner(true) };
}

/** Each mark of root `p`'s pose, by the key its id carries. */
const posesOf = (scene: ReturnType<typeof setup>['scene']) => new Map(
  scene.childrenOf('p' as NodeId).map((id) => [id.slice('p/'.length), scene.get(id)!.pose]),
);

describe('resizing a plot root', () => {
  it('commits its marks compiled at the new size, in the resize\'s undo entry', () => {
    const { scene, ctx, start } = setup();
    const before = posesOf(scene);
    const entries = scene.historyEntries().length;
    const drag = start();
    drag.onMove!(ctx({ x: 600, y: 300 }));
    drag.onEnd!(ctx({ x: 600, y: 300 }), 'commit');
    expect(scene.get('p' as NodeId)!.pose).toMatchObject({ width: 600, height: 300 });
    const want = compilePlot(DATA, { width: 600, height: 300 }, PLOT_THEME, measure);
    const after = posesOf(scene);
    expect([...after.keys()]).toEqual(want.map((m) => m.key));
    for (const m of want) expect(after.get(m.key)).toMatchObject({ x: m.pose.x, y: m.pose.y, width: m.pose.width, height: m.pose.height });
    expect(scene.historyEntries()).toHaveLength(entries + 1);
    scene.undo();
    expect(posesOf(scene)).toEqual(before);
  });

  it('lays its marks out at the new size from a corner that moves its origin', () => {
    const { scene, topLeft: { ctx, start } } = setup();
    const drag = start();
    drag.onMove!(ctx({ x: -200, y: 0 }));
    drag.onEnd!(ctx({ x: -200, y: 0 }), 'commit');
    expect(scene.get('p' as NodeId)!.pose).toMatchObject({ x: -200, width: 600 });
    const after = posesOf(scene);
    for (const m of compilePlot(DATA, { width: 600, height: 300 }, PLOT_THEME, measure)) {
      expect(after.get(m.key)).toMatchObject({ x: m.pose.x, width: m.pose.width });
    }
  });

  it('previews its marks at the new size while the drag runs', () => {
    const { scene, ctx, start } = setup();
    const drag = start();
    drag.onMove!(ctx({ x: 600, y: 300 }));
    const bar = compilePlot(DATA, { width: 600, height: 300 }, PLOT_THEME, measure).find((m) => m.key === 'bar:0:1')!;
    expect([...drag.previewIds!()!]).toContain('p/bar:0:1');
    expect(scene.overrides.read('p/bar:0:1' as NodeId)?.pose).toMatchObject({ x: bar.pose.x, width: bar.pose.width });
    drag.onEnd!(ctx({ x: 600, y: 300 }), 'cancel');
  });
});
