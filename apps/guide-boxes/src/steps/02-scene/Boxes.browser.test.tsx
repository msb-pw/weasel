import { cleanup, render } from '@testing-library/react';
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

it('paints each box in its fill with the default painter', async () => {
  const { container } = render(<Boxes />);
  const canvas = container.querySelector('canvas')!;
  // Bottom-right of each box, clear of its label.
  await expect.poll(() => colorAt(canvas, 150, 110)).toBe('#9ecae1');
  expect(colorAt(canvas, 330, 110)).toBe('#a1d99b');
  expect(colorAt(canvas, 510, 110)).toBe('#fdae6b');
});
