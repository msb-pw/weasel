import { describe, expect, it } from 'vitest';
import { cutKey } from './cut';

const range = { gap: 3, min: 1, max: 5 };

describe('cutKey', () => {
  it('steps a gap along the list, and goes to either end of its range', () => {
    expect(cutKey({ key: 'ArrowUp' }, range, 'y')).toEqual({ kind: 'move', gap: 2 });
    expect(cutKey({ key: 'ArrowDown' }, range, 'y')).toEqual({ kind: 'move', gap: 4 });
    expect(cutKey({ key: 'Home' }, range, 'y')).toEqual({ kind: 'move', gap: 1 });
    expect(cutKey({ key: 'End' }, range, 'x')).toEqual({ kind: 'move', gap: 5 });
  });

  it('reads Left and Right along x, mirrored right to left', () => {
    expect(cutKey({ key: 'ArrowRight' }, range, 'x')).toEqual({ kind: 'move', gap: 4 });
    expect(cutKey({ key: 'ArrowRight' }, range, 'x', 'rtl')).toEqual({ kind: 'move', gap: 2 });
    expect(cutKey({ key: 'ArrowDown' }, range, 'x')).toBeNull();
  });

  it('removes with Delete or Backspace, and leaves a chord alone', () => {
    expect(cutKey({ key: 'Backspace' }, range, 'y')).toEqual({ kind: 'remove' });
    expect(cutKey({ key: 'ArrowDown', metaKey: true }, range, 'y')).toBeNull();
  });
});
