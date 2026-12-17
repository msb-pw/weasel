/**
 * A change of rung drawn over several frames. The new drawing fades in over the old, then the old fades out from under
 * it, so between two opaque drawings nothing behind them shows through on the way, and no buffer is needed to mix them.
 */
import type { DrawCommand } from '@weasel-js/renderer';
import { overChildren, splitOverChildren } from '../overChildren';

/** How strongly the old drawing and the new one show `t` of the way through a change. With nothing on one side, the other
 *  fades straight in or out. */
export function fadeShares(fromNothing: boolean, toNothing: boolean, t: number): { old: number; fresh: number } {
  if (fromNothing) return { old: 0, fresh: toNothing ? 0 : t };
  if (toNothing) return { old: 1 - t, fresh: 0 };
  return { old: Math.min(1, 2 - 2 * t), fresh: Math.min(1, 2 * t) };
}

function faded(commands: DrawCommand[], alpha: number): DrawCommand[] {
  if (alpha <= 0 || commands.length === 0) return [];
  return alpha >= 1 ? commands : [{ kind: 'group', alpha, children: commands }];
}

/** Two paints of one node `t` of the way from `from` to `to`, each keeping what it draws over the node's children there. */
export function crossFaded(from: DrawCommand[], to: DrawCommand[], t: number): DrawCommand[] {
  const { old, fresh } = fadeShares(false, false, t);
  const [a, b] = [splitOverChildren(from), splitOverChildren(to)];
  const over = [...faded(a.over, old), ...faded(b.over, fresh)];
  return [...faded(a.under, old), ...faded(b.under, fresh), ...(over.length > 0 ? [overChildren(over)] : [])];
}

/** Put what `draw` pushes into each of `buckets` in one group at `alpha`; at nothing, it is not drawn. */
export function underAlpha(buckets: ReadonlyMap<string, DrawCommand[]>, alpha: number, draw: () => void): void {
  if (alpha <= 0) return;
  if (alpha >= 1) {
    draw();
    return;
  }
  const from = [...buckets.values()].map((bucket) => bucket.length);
  draw();
  let i = 0;
  for (const bucket of buckets.values()) {
    const drawn = bucket.splice(from[i++]!);
    if (drawn.length > 0) bucket.push({ kind: 'group', alpha, children: drawn });
  }
}
