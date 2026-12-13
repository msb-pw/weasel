import '@weasel-js/theme/tokens.css';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { pixelAt } from '@weasel-js/core/testing/canvasPixels';
import { Boxes } from './Boxes';

afterEach(cleanup);

/** The color the canvas painted at a CSS-pixel point, as `#rrggbb`. */
function colorAt(canvas: HTMLCanvasElement, x: number, y: number): string {
  const dpr = canvas.width / canvas.getBoundingClientRect().width;
  const [r, g, b] = pixelAt(canvas, Math.round(x * dpr), Math.round(y * dpr));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** On Start, clear of its label's text. */
const ON_START = { x: 60, y: 110 };
/** On the page below the backdrop, where nothing is. */
const EMPTY = { x: 300, y: 250 };
/** Just left of Start's left edge, on the backdrop: where Start's selection outline is drawn. */
const BESIDE_START = { x: 38, y: 90 };
/** The bindings this step adds, and the kit's delete key. */
const OURS = ['boxes.select', 'clearSelection', 'delete'];

/** Boxes at 100%, where a world unit is a CSS pixel, with ways to click the canvas, press a key, and read the logs. */
async function atHome() {
  const view = render(<Boxes />);
  const canvas = view.container.querySelector('canvas')!;
  fireEvent.click(view.getByRole('button', { name: '100%' }));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
  const rect = canvas.getBoundingClientRect();
  const pointer = (type: string, at: { x: number; y: number }, init: PointerEventInit) => canvas.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true,
    button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: rect.left + at.x, clientY: rect.top + at.y, ...init,
  }));
  const click = (at: { x: number; y: number }, init: PointerEventInit = {}) => {
    pointer('pointerdown', at, init);
    pointer('pointerup', at, init);
  };
  const press = (key: string) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key, code: key, bubbles: true, cancelable: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { key, code: key, bubbles: true, cancelable: true }));
  };
  const boxes = view.getByRole('listbox', { name: 'Boxes' });
  const selected = () => within(boxes).queryAllByRole('option', { selected: true }).map((option) => option.textContent);
  const rows = () => within(boxes).getAllByRole('option').map((option) => option.textContent);
  const log = view.getByRole('list', { name: 'Dispatches' });
  /** The newest record whose input line starts with `input`: that line, and each of this step's candidates as
   *  `[action, placed by, walk]`, in rank order. */
  const latest = (input: string) => {
    const item = within(log).queryAllByRole('listitem').find((li) => li.querySelector('p')!.textContent!.startsWith(input));
    if (!item) return null;
    const cells = within(item).getAllByRole<HTMLTableRowElement>('row').slice(1).map((tr) => [...tr.cells].map((td) => td.textContent));
    return {
      line: item.querySelector('p')!.textContent,
      candidates: cells.filter((c) => OURS.includes(c[0]!)).map((c) => [c[0], c[4], c[5]]),
    };
  };
  return { canvas, click, press, selected, rows, latest };
}

it('selects the box a click lands on, through the select binding', async () => {
  const { canvas, click, selected, latest } = await atHome();
  click(ON_START);
  await expect.poll(selected).toEqual(['Start']);
  await expect.poll(() => colorAt(canvas, BESIDE_START.x, BESIDE_START.y)).toBe('#f0e0a8');
  expect(latest('click')).toEqual({
    line: 'click ran boxes.select: handled',
    candidates: [['boxes.select', 'first', 'fired']],
  });
});

it('clears on empty canvas, where the clear binding outranks select by its target', async () => {
  const { click, selected, latest } = await atHome();
  click(ON_START);
  await expect.poll(selected).toEqual(['Start']);
  click(EMPTY);
  await expect.poll(selected).toEqual([]);
  expect(latest('click')).toEqual({
    line: 'click ran clearSelection: handled',
    candidates: [['clearSelection', 'first', 'fired'], ['boxes.select', 'specificity (target)', 'not-asked']],
  });
});

it('passes a Shift-click on empty canvas, which nothing else takes', async () => {
  const { click, selected, latest } = await atHome();
  click(ON_START);
  await expect.poll(selected).toEqual(['Start']);
  click(EMPTY, { shiftKey: true });
  await expect.poll(() => latest('click +shift')?.line).toBe('click +shift ran nothing: unhandled');
  expect(latest('click +shift')!.candidates).toEqual([['boxes.select', 'first', 'empty-handle']]);
  expect(selected()).toEqual(['Start']);
});

it('declines Delete with nothing selected, and deletes the selection once there is one', async () => {
  const { click, press, rows, latest } = await atHome();
  // A press on the canvas gives it the keys.
  click(EMPTY);
  press('Delete');
  await expect.poll(() => latest('key Delete')?.line).toBe('key Delete ran nothing: unhandled');
  expect(latest('key Delete')!.candidates).toEqual([['delete', 'first', 'declined: selection-required']]);

  click(ON_START);
  press('Delete');
  await expect.poll(() => latest('key Delete')?.line).toBe('key Delete ran delete: handled');
  await expect.poll(rows).not.toContain('Start');
});
