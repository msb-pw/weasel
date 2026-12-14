import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { pixelAt } from '@weasel-js/core/testing/canvasPixels';
import { BACKDROP, Stoat } from './Stoat';

afterEach(cleanup);

/** The color the canvas painted at a CSS-pixel point, as `#rrggbb`. */
function colorAt(canvas: HTMLCanvasElement, x: number, y: number): string {
  const dpr = canvas.width / canvas.getBoundingClientRect().width;
  const [r, g, b] = pixelAt(canvas, Math.round(x * dpr), Math.round(y * dpr));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Stoat at 100%, where a world unit is a CSS pixel. */
async function atHome() {
  const view = render(<Stoat />);
  const canvas = view.container.querySelector('canvas')!;
  fireEvent.click(view.getByRole('button', { name: '100%' }));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
  return { ...view, canvas };
}

it('moves the group by writing its pose, and leaves the box outside it alone', async () => {
  const { canvas, getByRole } = await atHome();
  // Below the Work box: the backdrop.
  await expect.poll(() => colorAt(canvas, 245, 145)).toBe(BACKDROP);

  fireEvent.click(getByRole('button', { name: 'Move group' }));
  // Work, a member, came 40 units down with its group; Start did not move.
  await expect.poll(() => colorAt(canvas, 245, 145)).toBe('#a1d99b');
  expect(colorAt(canvas, 60, 50)).toBe('#9ecae1');
});

it('turns the group about its center, members and all', async () => {
  const { canvas, getByRole } = await atHome();
  // Below the Done box's right end: the backdrop.
  await expect.poll(() => colorAt(canvas, 490, 135)).toBe(BACKDROP);

  fireEvent.click(getByRole('button', { name: 'Turn group' }));
  // Turned 15 degrees about (370, 80), the Done box's right end swings down over this point.
  await expect.poll(() => colorAt(canvas, 490, 135)).not.toBe(BACKDROP);
});

it('hides the backdrop layer, and lists the tree in paint order', async () => {
  const { canvas, getByRole } = await atHome();
  // Each row of the list: how deep it is nested, and its name. A layer's row is at level 1.
  const rows = () => within(getByRole('treegrid', { name: 'Paint order' })).getAllByRole('row')
    .map((row) => `${row.getAttribute('aria-level')} ${row.textContent}`);
  expect(rows()).toEqual([
    '1 backdrop layer', '2 backdrop',
    '1 boxes layer', '2 start', '3 start-label', '2 group', '3 work', '4 work-label', '3 done', '4 done-label',
  ]);

  // The backdrop is locked through its layer, not by a flag of its own.
  const pressed = (name: string) => getByRole('button', { name }).getAttribute('aria-pressed');
  expect(pressed('Lock backdrop layer')).toBe('true');
  expect(pressed('Lock backdrop')).toBe('false');
  fireEvent.click(getByRole('button', { name: 'Lock backdrop layer' }));
  expect(pressed('Lock backdrop layer')).toBe('false');

  // Between the Start box and the group, the backdrop covers the page; hidden, the page shows.
  expect(colorAt(canvas, 185, 85)).toBe(BACKDROP);
  fireEvent.click(getByRole('checkbox', { name: 'Show backdrop layer' }));
  await expect.poll(() => colorAt(canvas, 185, 85)).toBe('#ffffff');
});
