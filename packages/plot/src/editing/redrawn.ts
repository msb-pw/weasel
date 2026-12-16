/** What a redraw of a plot shows of the marks its root already has, matched by key. */
import type { AnyScene, NodeId } from '@weasel-js/core';
import type { PlotMarkData } from '../marks/types';
import { plotMarkKeyOf, type PlotSceneData, type PlotSpec } from '../plotScene';

/** What a redraw shows of root `rootId`'s marks, by the scene's ids. */
export interface RedrawnMarks {
  /** Each mark the redraw draws, matched by its key, so it holds whatever ids the marks have. */
  shown: Map<string, PlotSpec<string>>;
  /** Each mark the redraw leaves out, as data that paints nothing. */
  dropped: Map<string, PlotSceneData>;
}

/** What `redrawn`, root `rootId`'s marks as {@link markSpecs} names them, shows of the marks the root has. */
export function redrawnMarks(scene: AnyScene, rootId: string, redrawn: readonly PlotSpec<string>[]): RedrawnMarks {
  const byKey = new Map(redrawn.map((spec) => [(spec.data as PlotMarkData).plotMark.key, spec]));
  const shown = new Map<string, PlotSpec<string>>();
  const dropped = new Map<string, PlotSceneData>();
  for (const id of scene.childrenOf(rootId as NodeId)) {
    const node = scene.get(id);
    const key = plotMarkKeyOf(node);
    if (key === null) continue;
    const spec = byKey.get(key);
    if (spec !== undefined) shown.set(id, spec);
    else dropped.set(id, { plotMark: (node!.data as PlotMarkData).plotMark });
  }
  return { shown, dropped };
}
