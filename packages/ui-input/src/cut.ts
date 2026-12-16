import type { KeyPress } from './list';

/** What a key on a focused cut asks for: a gap to move to, or its removal. */
export type CutKey = { kind: 'move'; gap: number } | { kind: 'remove' };

/** The key a focused cut between a list's rows answers, or `null`: the arrows along the list step one gap, Home and
 *  End go to the ends of its range, Delete and Backspace remove it. Under `rtl` a list along `x` runs right to left,
 *  so its Left steps forward. */
export function cutKey(
  press: KeyPress,
  range: { gap: number; min: number; max: number },
  axis: 'x' | 'y',
  dir: 'ltr' | 'rtl' = 'ltr',
): CutKey | null {
  if (press.altKey || press.ctrlKey || press.metaKey) return null;
  const [back, on] = axis === 'y' ? ['ArrowUp', 'ArrowDown'] : dir === 'rtl' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
  switch (press.key) {
    case back: return { kind: 'move', gap: range.gap - 1 };
    case on: return { kind: 'move', gap: range.gap + 1 };
    case 'Home': return { kind: 'move', gap: range.min };
    case 'End': return { kind: 'move', gap: range.max };
    case 'Delete':
    case 'Backspace': return { kind: 'remove' };
    default: return null;
  }
}
