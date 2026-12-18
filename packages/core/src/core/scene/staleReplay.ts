/**
 * What a replay does with an op whose node or layer is not where its entry left it.
 *
 * An untracked edit changes the tree without the history stack hearing of it,
 * so an entry can name a node or layer that edit removed, or add one it already put
 * back. Replaying such an op is skipped rather than refused: a refusal leaves
 * the entry on top of its stack, and every entry beneath it out of reach. The
 * inverse of a skipped op is skipped too, so undo then redo changes nothing:
 * each op's `OpMemory` holds that.
 */
import { DECLARED_FIELD_KINDS } from './declaredFieldSetters';
import type { DependentsIndex } from './dependents';
import type { RemoveSnapshot } from './kitOps';
import { NODE_FLAG_KINDS } from './nodeFlags';
import type { NodeLineage } from './nodeLineage';
import type { OpMemory } from './opMemory';
import { createRemovalChecks, createTreeChecks } from './treeChecks';
import { hasChildren } from './treeShape';
import type { Node, NodeId } from './types';

/** Ops that edit one node, named by `id`, and nothing else. */
const NODE_KINDS: ReadonlySet<string> = new Set([
  'kit:setPose', 'kit:setData', 'kit:setDependsOn', 'kit:setLayout', ...DECLARED_FIELD_KINDS, ...NODE_FLAG_KINDS,
]);

/** A scene edit named a node the scene does not hold, or one it already does. */
export class SceneMembershipError extends Error {
  override name = 'SceneMembershipError';
}

export interface StaleReplay {
  /** Run a step that replays recorded ops. */
  during<T>(step: () => T): T;
  /** Whether replaying the op `memory` is of would address a node that is gone, or another under its id, or restore
   *  one that is already there. Always false outside `during`. */
  skips(memory: OpMemory, forward: boolean): boolean;
}

export function createStaleReplay<TData, TLayer extends string, TPose>(
  nodes: ReadonlyMap<NodeId, Node<TData, TLayer, TPose>>,
  layers: ReadonlyMap<TLayer, number>,
  dependents: Pick<DependentsIndex, 'dependentsOf'>,
  lineage: Pick<NodeLineage, 'differs'>,
): StaleReplay {
  let replaying = 0;
  const checks = createTreeChecks(nodes, layers, dependents);
  const { onLayer, fits, newlyDependedOn, keepsChildrenAbove, childless } = checks;
  const { cannotReturn, cannotTake } = createRemovalChecks(nodes, layers, lineage, checks);

  function stale({ kind, payload, made, taken: noted }: OpMemory, forward: boolean): boolean {
    switch (kind) {
      case 'kit:add': {
        const p = payload as { id: NodeId; parent: NodeId | null; layer: TLayer; dependedBy?: readonly NodeId[] };
        if (forward) return nodes.has(p.id) || !layers.has(p.layer) || !fits(p.id, p.layer, p.parent);
        const live = nodes.get(p.id);
        return live === undefined || lineage.differs(made, live) || !childless(p.id) || newlyDependedOn(p.id, p.dependedBy);
      }
      case 'kit:remove': {
        const p = payload as RemoveSnapshot<TData, TLayer, TPose>;
        return forward ? cannotTake(p, noted) : cannotReturn(p);
      }
      case 'kit:move': {
        const p = payload as { id: NodeId; fromParent: NodeId | null; toParent: NodeId | null };
        const node = nodes.get(p.id);
        return node === undefined || !fits(p.id, node.layer, forward ? p.toParent : p.fromParent);
      }
      case 'kit:setLayer': {
        const p = payload as { id: NodeId; from: TLayer; to: TLayer };
        const node = nodes.get(p.id);
        const layer = forward ? p.to : p.from;
        if (node === undefined || !layers.has(layer) || !fits(p.id, layer, node.parent)) return true;
        const at = layers.get(layer)!;
        return hasChildren(node) && node.children.some((c) => (layers.get(nodes.get(c)!.layer) ?? -1) < at);
      }
      case 'kit:setLayerVisible':
      case 'kit:setLayerLocked':
      case 'kit:setLayerParallax':
      case 'kit:renameLayer':
        return !layers.has((payload as { layer: TLayer }).layer);
      case 'kit:moveLayer': {
        const p = payload as { layer: TLayer; from: number; to: number };
        return !layers.has(p.layer) || !keepsChildrenAbove(p.layer, forward ? p.to : p.from);
      }
      case 'kit:addLayer':
      case 'kit:removeLayer': {
        const { id } = (payload as { record: { id: TLayer } }).record;
        const adds = (kind === 'kit:addLayer') === forward;
        // Taking away a layer nodes still sit on would leave them on none.
        return adds ? layers.has(id) : !layers.has(id) || onLayer(id);
      }
      default:
        return NODE_KINDS.has(kind) && !nodes.has((payload as { id: NodeId }).id);
    }
  }

  function skips(memory: OpMemory, forward: boolean): boolean {
    if (replaying === 0) return false;
    if (memory.skipped === !forward) {
      memory.skipped = undefined;
      return true;
    }
    if (!stale(memory, forward)) return false;
    memory.skipped = forward;
    return true;
  }

  return {
    during(step) {
      replaying++;
      try {
        return step();
      } finally {
        replaying--;
      }
    },
    skips,
  };
}
