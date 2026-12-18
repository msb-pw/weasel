import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { HistoryList } from './HistoryList';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const entries = (name: string, first: ReactNode = `${name} 0`) => [
  { id: '0', label: first }, { id: '1', label: `${name} 1` }, { id: '2', label: `${name} 2` },
];
const list = (name: string) => screen.getByRole('listbox', { name });

/** Gives every scrolling box a 50px window at the top of the page, and puts every row 2 at 100px, below it. */
function placeRowsTwoBelow(): void {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(50);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return DOMRect.fromRect({ x: 0, y: this.dataset.rowIndex === '2' ? 100 : 0, width: 100, height: 20 });
  });
}

describe('a history nested in a history of the same ids', () => {
  it('each keeps its own keys and focus', () => {
    const [outer, inner] = [vi.fn(), vi.fn()];
    const nested = <HistoryList aria-label="Inner" entries={entries('inner')} current={0} onJump={inner} />;
    render(<HistoryList aria-label="Outer" entries={entries('outer', nested)} current={1} onJump={outer} />);
    const innerRow = (n: number) => within(list('Inner')).getAllByRole('option')[n]!;
    act(() => innerRow(0).focus());
    fireEvent.keyDown(innerRow(0), { key: 'ArrowDown' });
    expect(innerRow(1)).toHaveFocus();
    fireEvent.keyDown(innerRow(1), { key: 'Enter' });
    expect(inner.mock.calls).toEqual([[1]]);
    expect(outer).not.toHaveBeenCalled();

    const outer1 = screen.getByRole('option', { name: 'outer 1' });
    act(() => outer1.focus());
    fireEvent.keyDown(outer1, { key: 'ArrowDown' });
    expect(screen.getByRole('option', { name: 'outer 2' })).toHaveFocus();
  });

  it('scrolls to the outer row in effect, past an inner row at that index', () => {
    const nested = <HistoryList aria-label="Inner" entries={entries('inner').slice(0, 2)} current={0} onJump={() => {}} />;
    const at = (current: number) => <HistoryList aria-label="Outer" entries={entries('outer', nested)} current={current} onJump={() => {}} />;
    const view = render(at(0));
    placeRowsTwoBelow();
    view.rerender(at(2));
    expect((view.container.firstElementChild as HTMLElement).scrollTop).toBe(70);
  });

  it('scrolls to no row of a history shown in place of its own', () => {
    const nested = <HistoryList aria-label="Inner" entries={entries('inner')} current={0} onJump={() => {}} />;
    const at = (current: number) => <HistoryList entries={[]} current={current} onJump={() => {}} empty={nested} />;
    const view = render(at(0));
    placeRowsTwoBelow();
    view.rerender(at(2));
    expect((view.container.firstElementChild as HTMLElement).scrollTop).toBe(0);
  });
});
