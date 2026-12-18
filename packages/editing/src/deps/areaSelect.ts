/**
 * `useAreaSelectDepSource` — wires the `areaSelect` dep consumed by
 * `areaSelectAction`. The dep exposes:
 *   - `hitTestArea(bounds)` — `hitTestRect`, an indexed pick walk that tests each
 *     node's drawn outline and honors clips, planes, and copies.
 *   - `getSelection` / `setSelection` — passthrough to the kit selection api.
 *
 * Built once per render and stabilized by `useDepSource` (which reads via a
 * ref internally), so callers can pass fresh selection/scene refs without
 * triggering re-registration.
 */
import { useDepSource } from '@weasel-js/routing/react';
import { useLatest } from '@weasel-js/react';
import type { AreaSelectDep, PickingView, PoseDescriptor } from '@weasel-js/core/engine';
import type { Scene, NodeId, ScenePickSourceOptions } from '@weasel-js/core';
import type { SelectionApi } from '@weasel-js/routing';
import { hitTestRect, regionPickOptions } from '@weasel-js/core';

export function useAreaSelectDepSource(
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

  useDepSource('areaSelect', (): AreaSelectDep => {
    const sc = sceneRef.current;
    const s = selectionRef.current;
    const d = descriptorRef.current;
    const a = alphaOfRef.current;
    const r = reachableRef.current;
    const t = targetOfRef.current;
    const l = lodForRef.current;
    const keep = (ids: NodeId[]): NodeId[] => (r ? ids.filter((id) => r(id)) : ids);
    return {
      hitTestArea: (bounds, view) =>
        keep(hitTestRect(sc, bounds, regionPickOptions(view, a, l?.(view)), d)),
      ...(t ? { targetOf: t } : {}),
      getSelection: () => s.current as NodeId[],
      setSelection: (ids) => s.set(ids),
    };
  });
}
