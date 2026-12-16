import { StrictMode, useLayoutEffect } from 'react';
import { describe, expect, it } from 'vitest';
import { act, render, renderHook } from '@testing-library/react';
import { useControlEdits } from './useControlEdits';

interface Props { value: number; owner?: string; refuses?: boolean; previews?: boolean }

function setup(initialProps: Props) {
  const log: string[] = [];
  const hook = renderHook(({ value, owner, refuses, previews = true }: Props) => useControlEdits(value, {
    onInput: previews ? (v) => log.push(`${owner} input ${v}`) : undefined,
    onChange: (v) => log.push(`${owner} change ${v}`),
    onCancel: () => log.push(`${owner} cancel`),
  }, { owner, refuses }), { initialProps, wrapper: StrictMode });
  return { ...hook, log };
}

describe('useControlEdits', () => {
  it("cancels the old owner's edit through the old owner's callbacks, and draws the new owner's value at once", () => {
    const { result, rerender, log } = setup({ value: 5, owner: 'a', previews: false });
    const edit = result.current.edits.begin()!;
    act(() => edit.input(8));
    expect(result.current.shown).toBe(8);
    rerender({ value: 5, owner: 'b', previews: false });
    expect(result.current.shown).toBe(5);
    act(() => edit.commit(9));
    expect(log).toEqual(['a cancel']);
  });

  it('puts the old value back to the old owner', () => {
    const { result, rerender, log } = setup({ value: 5, owner: 'a' });
    act(() => result.current.edits.begin()!.input(8));
    rerender({ value: 70, owner: 'b' });
    expect(log).toEqual(['a input 8', 'a input 5', 'a cancel']);
  });

  it('cancels once the control refuses, and opens nothing while it does', () => {
    const { result, rerender, log } = setup({ value: 5, owner: 'a' });
    act(() => result.current.edits.begin()!.input(8));
    rerender({ value: 8, owner: 'a', refuses: true });
    expect(log.slice(1)).toEqual(['a input 5', 'a cancel']);
    expect(result.current.edits.begin()).toBeNull();
  });

  it('drops a commit-only draft once the value moves, and does not revive it', () => {
    const { result, rerender } = setup({ value: 5, previews: false });
    act(() => result.current.edits.begin()!.input(8));
    rerender({ value: 6, previews: false });
    expect(result.current.shown).toBe(6);
    rerender({ value: 5, previews: false });
    expect(result.current.shown).toBe(5);
  });

  it('cancels on unmount', () => {
    const { result, unmount, log } = setup({ value: 5, owner: 'a' });
    act(() => result.current.edits.begin()!.input(8));
    unmount();
    expect(log).toEqual(['a input 8', 'a input 5', 'a cancel']);
  });

  it("puts a nested control's cancel back into the value of the render it ends in", () => {
    type V = { a: number; b: number };
    const sent: V[] = [];
    let begin!: () => void;
    function Nested({ ends, onCancel }: { ends: boolean; onCancel: () => void }) {
      useLayoutEffect(() => { if (ends) onCancel(); });
      return null;
    }
    function Control({ value, ends }: { value: V; ends: boolean }) {
      const { edits } = useControlEdits<V>(value, { onInput: (v) => sent.push(v) });
      const a = edits.nested('a', () => edits.begin<number>({ read: (v) => v.a, write: (v, n) => ({ ...v, a: n }) }));
      begin = () => a.onInput(2);
      return <Nested ends={ends} onCancel={a.onCancel} />;
    }
    const { rerender } = render(<Control value={{ a: 1, b: 1 }} ends={false} />);
    act(() => begin());
    rerender(<Control value={{ a: 2, b: 9 }} ends />);
    expect(sent.at(-1)).toEqual({ a: 1, b: 9 });
  });
});
