/**
 * Stepping a history's stacks: moving entries between undo and redo, and
 * applying what each move takes.
 */
import type { Op } from './op';
import { textOf } from './textOf';
import type { Entry, HistoryLogger } from './serialized';
import type { HistorySelection, HistoryStep } from './historyTypes';
import { stepOf, type Settle } from './entryOps';
import { rollBack } from './rollback';

/** The entries a walk moved, in the order moved, and what it applied for each. */
export interface Walked {
  walked: Entry[];
  applied: Op[][];
}

export interface WalkEnv {
  undoStack: Entry[];
  redoStack: Entry[];
  selection: HistorySelection | undefined;
  applyAllOrNothing(ops: Op[], settle?: Settle): boolean;
  logger: HistoryLogger;
  /** Tells the history's listeners of a step. */
  report(step: HistoryStep): void;
}

/** The selections each entry a walk from the stacks' depth to `n` would cross holds now, and a way to put them back. */
function selectionsOnWay(undoStack: Entry[], redoStack: Entry[], n: number): () => void {
  const start = undoStack.length;
  const crossed = n < start ? undoStack.slice(n) : redoStack.slice(Math.max(0, redoStack.length - (n - start)));
  const held = crossed.map(({ selectionBefore, selectionAfter }) => ({ selectionBefore, selectionAfter }));
  return () => crossed.forEach((entry, i) => {
    const { selectionBefore, selectionAfter } = held[i]!;
    if (selectionBefore) entry.selectionBefore = selectionBefore;
    else delete entry.selectionBefore;
    if (selectionAfter) entry.selectionAfter = selectionAfter;
    else delete entry.selectionAfter;
  });
}

/** After a step over the `ran` half of a coalesced entry, hand what each op's owner remembers of it to the op that
 *  stands for the same edit in the `next` half. An op both halves hold needs none. `paired` halves match by index;
 *  others by coalesce key, a repeated one in order, since a batch may list its keys in another order than the one it
 *  replaced. */
function passMemory(ran: readonly Op[], next: readonly Op[], paired: boolean): void {
  if (paired) {
    for (let i = 0; i < ran.length; i++) {
      const from = ran[i]!.replayMemory;
      if (from === undefined) continue;
      const to = next[i]!.replayMemory;
      if (to !== undefined && to !== from) from.pass(to);
    }
    return;
  }
  if (!ran.some((op) => op.replayMemory !== undefined)) return;
  const held = new Set(ran), both = new Set(next);
  const waiting = new Map<string, Op[]>();
  for (const op of next) {
    if (op.coalesceKey === undefined || held.has(op)) continue;
    const same = waiting.get(op.coalesceKey);
    if (same) same.push(op);
    else waiting.set(op.coalesceKey, [op]);
  }
  for (const op of ran) {
    if (op.coalesceKey === undefined || both.has(op)) continue;
    const to = waiting.get(op.coalesceKey)?.shift()?.replayMemory;
    if (to !== undefined) op.replayMemory?.pass(to);
  }
}

export function createWalk(env: WalkEnv) {
  const { undoStack, redoStack, selection, applyAllOrNothing } = env;

  function invertEntry(entry: Entry): Op[] {
    return [...entry.baseOps].reverse().map((op) => op.invert());
  }

  /** Copy on read: the caller's array is theirs to mutate. */
  function readSelection(): readonly string[] | undefined {
    return selection ? [...selection.get()] : undefined;
  }

  /** Whether the halves pair op for op, so each op of one undoes a failed step over its partner in the other.
   *  A coalesced batch may list its keys in another order than the first, so position alone does not pair them,
   *  and a key two ops share names neither, so matching keys pair them only when no key repeats. */
  function aligned(entry: Entry): boolean {
    const { forwardOps, baseOps } = entry;
    if (forwardOps.length !== baseOps.length) return false;
    if (baseOps.length === 1) return forwardOps[0]!.coalesceKey === baseOps[0]!.coalesceKey;
    const keys = new Set<string | undefined>();
    for (let i = 0; i < baseOps.length; i++) {
      const key = baseOps[i]!.coalesceKey;
      if (forwardOps[i]!.coalesceKey !== key || keys.has(key)) return false;
      keys.add(key);
    }
    return true;
  }

  /** Apply what walking `entry` backwards takes, noting the selection it leaves. */
  function stepBack(entry: Entry): Op[] {
    const leaving = readSelection();
    const coalesced = entry.forwardOps !== entry.baseOps;
    const inverses = invertEntry(entry);
    const paired = coalesced && aligned(entry);
    applyAllOrNothing(inverses, !coalesced ? undefined : paired
      ? { twins: [...entry.forwardOps].reverse(), inverted: false }
      : { from: [...entry.baseOps].reverse(), other: entry.forwardOps, inverted: false });
    if (coalesced) passMemory(entry.baseOps, entry.forwardOps, paired);
    if (leaving) entry.selectionAfter = leaving;
    return inverses;
  }

  /** Mirror of `stepBack`. */
  function stepForward(entry: Entry): void {
    const leaving = readSelection();
    const coalesced = entry.forwardOps !== entry.baseOps;
    const paired = coalesced && aligned(entry);
    applyAllOrNothing(entry.forwardOps, !coalesced ? undefined : paired
      ? { twins: entry.baseOps, inverted: true }
      : { from: entry.forwardOps, other: [...entry.baseOps].reverse(), inverted: true });
    if (coalesced) passMemory(entry.forwardOps, entry.baseOps, paired);
    if (leaving) entry.selectionBefore = leaving;
  }

  /** Step until `n` entries are on the undo stack, recording each move in `into`. An entry changes
   *  stacks once its ops have applied and before its selection is restored, so a throw from either
   *  leaves both stacks describing the state as it is, and `into` what moved. The selection is
   *  restored after the ops, so an entry that also carries a `setSelection`-style op can't overwrite it. */
  function walkTo(n: number, into: Walked = { walked: [], applied: [] }): Walked {
    while (undoStack.length > n) {
      const entry = undoStack[undoStack.length - 1]!;
      const inverses = stepBack(entry);
      undoStack.pop();
      redoStack.push(entry);
      into.walked.push(entry);
      into.applied.push(inverses);
      if (selection && entry.selectionBefore) selection.set(entry.selectionBefore);
    }
    while (undoStack.length < n && redoStack.length > 0) {
      const entry = redoStack[redoStack.length - 1]!;
      stepForward(entry);
      redoStack.pop();
      undoStack.push(entry);
      into.walked.push(entry);
      into.applied.push(entry.forwardOps);
      if (selection && entry.selectionAfter) selection.set(entry.selectionAfter);
    }
    return into;
  }

  /** Walk to `n`, or, when that throws, back to where the walk began rather
   *  than stopping partway, with each entry's selections as they were, and
   *  rethrow. A second throw on the way back is logged: the stacks still match
   *  the state, at whatever depth that walk reached. Both walks record into
   *  `into`, in the order they ran. */
  function walkOrReturn(n: number, into: Walked): void {
    const start = undoStack.length;
    const putBack = selection ? selectionsOnWay(undoStack, redoStack, n) : undefined;
    try {
      walkTo(n, into);
    } catch (err) {
      try {
        rollBack(() => walkTo(start, into));
        putBack?.();
      } catch (back) {
        env.logger.warn(`goto: returning to depth ${start} threw: ${textOf(back)}`);
      }
      throw err;
    }
  }

  /** Run a walk and report what it applied whenever it leaves the stacks somewhere new, a throw
   *  partway through included. */
  function reported(kind: 'undo' | 'redo' | 'goto', walk: (into: Walked) => void): void {
    const start = undoStack.length;
    const into: Walked = { walked: [], applied: [] };
    try {
      walk(into);
    } finally {
      if (undoStack.length !== start) env.report(stepOf(kind, into.walked, into.applied));
    }
  }

  return { walkTo, walkOrReturn, reported, readSelection };
}
