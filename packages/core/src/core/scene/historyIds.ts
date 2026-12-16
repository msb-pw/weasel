/** The node ids a serialized history adds or removes: ones a restored undo or redo can bring back. */
import type { SerializedHistory, SerializedHistoryEntry, SerializedOp } from '@weasel-js/history';
import { revertName } from './opTable';

const ADDS = new Set(['kit:add', revertName('kit:add')]);
const REMOVES = new Set(['kit:remove', revertName('kit:remove')]);

export function idsNamedBy(snapshot: SerializedHistory): Set<string> {
  const ids = new Set<string>();
  const readOps = (ops: readonly SerializedOp[]) => {
    for (const op of ops) {
      const args = op.args as { id?: unknown; nodes?: unknown } | null;
      if (args === null || typeof args !== 'object') continue;
      if (ADDS.has(op.name) && typeof args.id === 'string') ids.add(args.id);
      if (REMOVES.has(op.name) && Array.isArray(args.nodes)) {
        for (const n of args.nodes as unknown[]) {
          const id = n !== null && typeof n === 'object' ? (n as { id?: unknown }).id : undefined;
          if (typeof id === 'string') ids.add(id);
        }
      }
    }
  };
  const read = (entries: readonly SerializedHistoryEntry[]) => {
    for (const { forwardOps, baseOps } of entries) {
      readOps(forwardOps);
      // One list, where nothing coalesced into the entry.
      if (baseOps !== forwardOps) readOps(baseOps);
    }
  };
  read(snapshot.undoStack);
  read(snapshot.redoStack);
  for (const b of snapshot.branches ?? []) read(b.entries);
  return ids;
}
