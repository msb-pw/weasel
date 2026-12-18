/** What a replay asks of the tree as it stands before running an op: whether its nodes and layers can go where it puts them. */
import type { DependentsIndex } from './dependents';
import type { RemoveSnapshot } from './kitOps';
import type { NodeLineage, Noted } from './nodeLineage';
import { hasChildren } from './treeShape';
import type { Node, NodeId } from './types';

export type TreeChecks<TLayer extends string> = ReturnType<typeof createTreeChecks<unknown, TLayer, unknown>>;

export function createTreeChecks<TData, TLayer extends string, TPose>(
  nodes: ReadonlyMap<NodeId, Node<TData, TLayer, TPose>>,
  layers: ReadonlyMap<TLayer, number>,
  dependents: Pick<DependentsIndex, 'dependentsOf'>,
) {
  /** Whether some node is on `layer`. */
  const onLayer = (layer: TLayer): boolean => {
    for (const n of nodes.values()) if (n.layer === layer) return true;
    return false;
  };
  /** Whether a node on `layer` can sit under `parent`: the parent is there,
   *  is not `id` or below it, and paints no higher than `layer`. */
  const fits = (id: NodeId, layer: TLayer, parent: NodeId | null): boolean => {
    if (parent === null) return true;
    const p = nodes.get(parent);
    if (p === undefined || (layers.get(layer) ?? -1) < (layers.get(p.layer) ?? -1)) return false;
    for (let at: NodeId | null = parent; at !== null; at = nodes.get(at)?.parent ?? null) if (at === id) return false;
    return true;
  };
  /** Whether a live node `taken` does not hold depends on `id`: removing it would leave that one pointing at none. */
  const dependedOnOutside = (id: NodeId, taken: ReadonlySet<NodeId> | null): boolean => {
    for (const d of dependents.dependentsOf(id)) if (d !== id && nodes.has(d) && taken?.has(d) !== true) return true;
    return false;
  };
  /** Whether a live node besides those in `ahead` names `id` in its `dependsOn`: taking `id` out would leave it
   *  pointing at none, where the ones in `ahead` named it before it was there. */
  const newlyDependedOn = (id: NodeId, ahead: readonly NodeId[] | undefined): boolean => {
    for (const d of dependents.dependentsOf(id)) if (nodes.has(d) && !(ahead?.includes(d) ?? false)) return true;
    return false;
  };
  /** Whether placing `layer` at `index` keeps every child on a layer no lower than its parent's. */
  const keepsChildrenAbove = (layer: TLayer, index: number): boolean => {
    const order = [...layers.keys()].sort((a, b) => layers.get(a)! - layers.get(b)!).filter((l) => l !== layer);
    order.splice(index, 0, layer);
    const place = new Map(order.map((l, i) => [l, i]));
    for (const n of nodes.values()) {
      const parent = n.parent === null ? undefined : nodes.get(n.parent);
      if (parent && place.get(n.layer)! < place.get(parent.layer)!) return false;
    }
    return true;
  };
  /** Whether `id` has no children but those in `within`. */
  const childless = (id: NodeId, within?: ReadonlySet<NodeId>): boolean => {
    const node = nodes.get(id);
    return node === undefined || !hasChildren(node) || node.children.every((c) => within?.has(c) === true);
  };
  return { onLayer, fits, dependedOnOutside, newlyDependedOn, keepsChildrenAbove, childless };
}

/** The checks a `kit:remove` asks before each of its halves. */
export function createRemovalChecks<TData, TLayer extends string, TPose>(
  nodes: ReadonlyMap<NodeId, Node<TData, TLayer, TPose>>,
  layers: ReadonlyMap<TLayer, number>,
  lineage: Pick<NodeLineage, 'differs'>,
  { fits, childless, dependedOnOutside }: Pick<TreeChecks<TLayer>, 'fits' | 'childless' | 'dependedOnOutside'>,
) {
  /** Whether undoing a removal could not put its nodes back: one is there, or its layer or the parent it goes under is not. */
  const cannotReturn = ({ nodes: gone, detached }: RemoveSnapshot<TData, TLayer, TPose>): boolean => {
    for (const n of gone) if (nodes.has(n.id) || !layers.has(n.layer)) return true;
    if (gone.length === 1) return !fits(gone[0]!.id, gone[0]!.layer, detached[0]?.parent ?? null);
    const layerOf = new Map(gone.map((n) => [n.id, n.layer]));
    if (!detached.every((d) => fits(d.id, layerOf.get(d.id)!, d.parent))) return true;
    // The restored subtree's own pairs: an untracked layer move can have put a child's layer under its parent's.
    return gone.some((n) => {
      const parentLayer = n.parent === null ? undefined : layerOf.get(n.parent);
      return parentLayer !== undefined && layers.get(n.layer)! < layers.get(parentLayer)!;
    });
  };
  /** Whether redoing a removal would take another node than it took, or leave one it did not stranded. */
  const cannotTake = (
    { nodes: gone, detached }: RemoveSnapshot<TData, TLayer, TPose>, noted: readonly Noted[] | undefined,
  ): boolean => {
    const taken = gone.length === 1 ? null : new Set(gone.map((n) => n.id));
    const roots = taken && new Set(detached.map((d) => d.id));
    for (let i = 0; i < gone.length; i++) {
      const { id } = gone[i]!;
      const live = nodes.get(id);
      if (live === undefined || lineage.differs(noted?.[i], live) || !childless(id, taken ?? undefined) || dependedOnOutside(id, taken)) return true;
      // Only the detached roots leave a parent's children; an inner node moved out would be left listed there.
      if (roots && !roots.has(id) && (live.parent === null || !taken!.has(live.parent))) return true;
    }
    return false;
  };
  return { cannotReturn, cannotTake };
}
