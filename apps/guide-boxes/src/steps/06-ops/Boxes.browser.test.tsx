import { cleanup, fireEvent, render } from '@testing-library/react';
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
  const history = () => view.getByRole('status', { name: 'Undo entries' }).textContent;
  return { ...view, canvas, history };
}

it('adds a box and its label as one entry, and deletes them with one op', async () => {
  const { canvas, getByRole, history } = await atHome();
  // The first free slot, inside its top-left corner: the bare page.
  await expect.poll(() => colorAt(canvas, 55, 195)).toBe('#ffffff');
  expect(history()).toBe('Undo entries: 0, latest: none');

  fireEvent.click(getByRole('button', { name: 'Add box' }));
  await expect.poll(() => colorAt(canvas, 55, 195)).toBe('#dadaeb');
  expect(history()).toBe('Undo entries: 1, latest: Add box');

  fireEvent.click(getByRole('button', { name: 'Delete box' }));
  await expect.poll(() => colorAt(canvas, 55, 195)).toBe('#ffffff');
  expect(history()).toBe('Undo entries: 2, latest: Delete box');
});

it('hands each fill to the next box in one entry', async () => {
  const { canvas, getByRole, history } = await atHome();
  // Inside the Work box's top-left corner.
  await expect.poll(() => colorAt(canvas, 235, 55)).toBe('#a1d99b');

  fireEvent.click(getByRole('button', { name: 'Recolor' }));
  // Work takes Start's fill, and Start takes Done's gradient.
  await expect.poll(() => colorAt(canvas, 235, 55)).toBe('#9ecae1');
  expect(colorAt(canvas, 60, 50)).not.toBe('#9ecae1');
  expect(history()).toBe('Undo entries: 1, latest: Recolor');
});
