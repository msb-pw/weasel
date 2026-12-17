/** What a redraw of a plot shows of the marks its root already has, matched by key. */
import type { AnyScene, NodeId, ProposedNode } from '@weasel-js/core';
import type { PlotMarkData } from '../marks/types';
import { plotMarkKeyOf, type PlotSceneData, type PlotSpec } from '../plotScene';

/** What a redraw shows of root `rootId`'s marks, by the scene's ids. */
export interface RedrawnMarks {
  /** Each mark the redraw draws, matched by its key, so it holds whatever ids the marks have. */
  shown: Map<string, PlotSpec<string>>;
  /** Each mark the redraw leaves out, as data that paints nothing. */
  dropped: Map<string, PlotSceneData>;
  /** Each mark the root has none of, in its place among the root's children, for a preview's `previewAdds`. */
  added: ProposedNode[];
}

/** What `redrawn`, root `rootId`'s marks as {@link markSpecs} names them, shows of the marks the root has. */
export function redrawnMarks(scene: AnyScene, rootId: string, redrawn: readonly PlotSpec<string>[]): RedrawnMarks {
  const byKey = new Map(redrawn.map((spec) => [(spec.data as PlotMarkData).plotMark.key, spec]));
  const children = scene.childrenOf(rootId as NodeId);
  const idOf = new Map<string, string>();
  const shown = new Map<string, PlotSpec<string>>();
  const dropped = new Map<string, PlotSceneData>();
  for (const id of children) {
    const node = scene.get(id);
    const key = plotMarkKeyOf(node);
    if (key === null) continue;
    if (!idOf.has(key)) idOf.set(key, id);
    const spec = byKey.get(key);
    if (spec !== undefined) shown.set(id, spec);
    else dropped.set(id, { plotMark: (node!.data as PlotMarkData).plotMark });
  }
  return { shown, dropped, added: addedMarks(children, redrawn, idOf) };
}

/** The marks of `redrawn` the root has none of (`idOf` has no id for their key), each just above the mark drawn before
 *  it, or, drawn first, where the root's marks begin. */
function addedMarks(
  children: readonly string[], redrawn: readonly PlotSpec<string>[], idOf: ReadonlyMap<string, string>,
): ProposedNode[] {
  /** The added marks, by the child they go above; `null` for those below every mark. */
  const above = new Map<string | null, PlotSpec<string>[]>();
  let last: string | null = null;
  for (const spec of redrawn) {
    const id = idOf.get((spec.data as PlotMarkData).plotMark.key!);
    if (id !== undefined) last = id;
    else {
      const beside = above.get(last);
      if (beside) beside.push(spec);
      else above.set(last, [spec]);
    }
  }
  if (above.size === 0) return [];
  const marks = new Set(idOf.values());
  const out: ProposedNode[] = [];
  let index = 0;
  const place = (specs: readonly PlotSpec<string>[] | undefined) => {
    for (const spec of specs ?? []) out.push({ ...spec, id: spec.id!, index: index++ });
  };
  let begun = false;
  for (const id of children) {
    if (!begun && marks.has(id)) {
      begun = true;
      place(above.get(null));
    }
    index++;
    place(above.get(id));
  }
  if (!begun) {
    index = 0;
    place(above.get(null));
  }
  return out;
}
