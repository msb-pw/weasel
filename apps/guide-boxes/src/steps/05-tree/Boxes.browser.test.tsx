import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { pixelAt } from '@weasel-js/core/testing/canvasPixels';
import { BACKDROP, Boxes } from './Boxes';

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
  const { canvas, container, getByRole } = await atHome();
  const nodes = () => [...container.querySelectorAll('.boxes-tree-node')]
    .map((li) => `${li.getAttribute('data-depth')} ${li.textContent}`);
  expect(nodes()).toEqual([
    '0 backdrop (locked)',
    '0 start', '1 start-label', '0 group', '1 work', '2 work-label', '1 done', '2 done-label',
  ]);

  fireEvent.click(getByRole('checkbox', { name: 'Lock backdrop' }));
  expect(nodes()[0]).toBe('0 backdrop');

  // Between the Start box and the group, the backdrop covers the page; hidden, the page shows.
  expect(colorAt(canvas, 185, 85)).toBe(BACKDROP);
  fireEvent.click(getByRole('checkbox', { name: 'Show backdrop' }));
  await expect.poll(() => colorAt(canvas, 185, 85)).toBe('#ffffff');
});
