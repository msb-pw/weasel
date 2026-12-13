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

/** Boxes at 100%, where a world unit is a CSS pixel. */
async function atHome() {
  const view = render(<Boxes />);
  const canvas = view.container.querySelector('canvas')!;
  fireEvent.click(view.getByRole('button', { name: '100%' }));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
  const list = view.getByRole('list', { name: 'History' });
  const history = () => within(list).getAllByRole('button').map((b) => b.textContent);
  const entry = (label: string) => within(list).getByRole('button', { name: label });
  const slider = view.getByRole('slider', { name: "Start's color" });
  return { ...view, canvas, history, entry, slider };
}

it('folds a drag of the color slider into one entry, and undoes it in one step', async () => {
  const { canvas, getByRole, history, slider } = await atHome();
  for (const value of ['1', '2', '3']) fireEvent.change(slider, { target: { value } });
  fireEvent.pointerUp(slider);
  // Inside Start's top-left corner: the slider's fourth color.
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#fdd0a2');
  expect(history()).toEqual(['Start of history', 'Color']);

  fireEvent.click(getByRole('button', { name: 'Undo' }));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
  expect(getByRole('status', { name: 'Last step' }).textContent).toBe('Last step: undo: Color');

  fireEvent.click(getByRole('button', { name: 'Redo' }));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#fdd0a2');
});

it('starts a new entry for each drag, once letting go seals the last', async () => {
  const { history, slider } = await atHome();
  fireEvent.change(slider, { target: { value: '1' } });
  fireEvent.pointerUp(slider);
  fireEvent.change(slider, { target: { value: '2' } });
  fireEvent.pointerUp(slider);
  expect(history()).toEqual(['Start of history', 'Color', 'Color']);
});

it('jumps to any entry in the list, keeping the ones after it to redo', async () => {
  const { canvas, getByRole, history, entry } = await atHome();
  fireEvent.click(getByRole('button', { name: 'Add box' }));
  fireEvent.click(getByRole('button', { name: 'Recolor' }));
  // Inside the Work box's top-left corner, which Recolor fills with Start's blue.
  await expect.poll(() => colorAt(canvas, 235, 55)).toBe('#9ecae1');

  // Back past both: the added box's slot is bare page again.
  fireEvent.click(entry('Start of history'));
  await expect.poll(() => colorAt(canvas, 55, 195)).toBe('#ffffff');
  expect(colorAt(canvas, 235, 55)).toBe('#a1d99b');
  expect(history()).toEqual(['Start of history', 'Add box', 'Recolor']);

  fireEvent.click(entry('Add box'));
  await expect.poll(() => colorAt(canvas, 55, 195)).toBe('#dadaeb');
  expect(colorAt(canvas, 235, 55)).toBe('#a1d99b');
});

it('keeps the newest 20 entries', async () => {
  const { getByRole, history } = await atHome();
  for (let i = 0; i < 25; i++) fireEvent.click(getByRole('button', { name: 'Move group' }));
  expect(history()).toHaveLength(21);
});
