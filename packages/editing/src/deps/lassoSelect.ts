/**
 * `useLassoSelectDepSource` — wires the `lassoSelect` dep consumed by
 * `lassoSelectAction`: `hitTestLasso` tests the lasso polygon itself, and
 * `hitTestArea` is the same silhouette-aware rect test `areaSelect` uses.
 */
import { useDepSource } from '@weasel-js/routing/react';
import { useLatest } from '@weasel-js/react';
import type { LassoSelectDep, PickingView, PoseDescriptor } from '@weasel-js/core/engine';
import type { Scene, NodeId, ScenePickSourceOptions } from '@weasel-js/core';
import type { SelectionApi } from '@weasel-js/routing';
import { hitTestRect, hitTestLassoPolygon, regionPickOptions } from '@weasel-js/core';

export function useLassoSelectDepSource(
  scene: Scene<unknown, string, unknown>,
  selection: SelectionApi,
  descriptor?: PoseDescriptor<unknown>,
  /** The painted alpha the surface's layers apply, which every view shares. */
  alphaOf?: (id: string) => number,
  /** Whether a node can be reached at all: the canvas's one answer, which picking reads too. */
  reachable?: (id: string) => boolean,
  /** The node selecting a hit selects, as a click picks. */
  targetOf?: (id: string) => string,
  /** What a view draws each node as (`CanvasPickers.lodFor`), so a group drawn as one box is taken as one item.
   *  Absent, every node is tested at full detail. */
  lodFor?: (view?: PickingView) => ScenePickSourceOptions<unknown>['lod'],
): void {
  const sceneRef = useLatest(scene);
  const selectionRef = useLatest(selection);
  const descriptorRef = useLatest(descriptor);
  const alphaOfRef = useLatest(alphaOf);
  const reachableRef = useLatest(reachable);
  const targetOfRef = useLatest(targetOf);
  const lodForRef = useLatest(lodFor);

  useDepSource('lassoSelect', (): LassoSelectDep => {
    const sc = sceneRef.current;
    const s = selectionRef.current;
    const d = descriptorRef.current;
    const a = alphaOfRef.current;
    const r = reachableRef.current;
    const t = targetOfRef.current;
    const l = lodForRef.current;
    const keep = (ids: NodeId[]): NodeId[] => (r ? ids.filter((id) => r(id)) : ids);
    return {
      hitTestLasso: (polygon, mode, view) =>
        keep(hitTestLassoPolygon(sc, polygon, mode, regionPickOptions(view, a, l?.(view)), d)),
      hitTestArea: (bounds, view) =>
        keep(hitTestRect(sc, bounds, regionPickOptions(view, a, l?.(view)), d)),
      ...(t ? { targetOf: t } : {}),
      getSelection: () => s.current as NodeId[],
      setSelection: (ids) => s.set(ids as NodeId[]),
    };
  });
}
