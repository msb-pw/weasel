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

it('paints each box from its data, over a grid on the page', async () => {
  const { container, getByRole } = render(<Boxes />);
  const canvas = container.querySelector('canvas')!;
  const white = '#ffffff';

  // At 100%, a world unit is a CSS pixel, so the first box spans x 40 to 160 and y 40 to 120.
  fireEvent.click(getByRole('button', { name: '100%' }));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
  // Its 2-unit stroke is centered on the left edge.
  await expect.poll(() => colorAt(canvas, 40, 80)).toBe('#3182bd');

  // The grid draws over the page and under the boxes: a line at x = 100, and white in the middle of a cell.
  expect([colorAt(canvas, 99, 210), colorAt(canvas, 100, 210)]).not.toEqual([white, white]);
  expect(colorAt(canvas, 110, 210)).toBe(white);
  // Inside a box, the box covers the grid line.
  expect(colorAt(canvas, 100, 50)).toBe('#9ecae1');
});
