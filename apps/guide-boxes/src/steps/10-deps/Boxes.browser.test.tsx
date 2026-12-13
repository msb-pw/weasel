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

/** Boxes at 100%, where a world unit is a CSS pixel, once the canvas has registered its actions. */
async function atHome() {
  const view = render(<Boxes />);
  const canvas = view.container.querySelector('canvas')!;
  // The history list's rows share their labels with the buttons that made them ("Group", "Add box"); skip them.
  const button = (name: string) => {
    const found = view.getAllByRole('button', { name }).filter((b) => !b.closest('[aria-label="History"]'));
    expect(found).toHaveLength(1);
    return found[0];
  };
  fireEvent.click(button('100%'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
  await expect.poll(() => button('Delete').title).toBe('selection-required');
  const list = view.getByRole('list', { name: 'Boxes' });
  const row = (name: string) => within(list).getByRole('button', { name });
  const paintColor = view.getByLabelText('Paint color');
  return { canvas, button, row, paintColor };
}

it('refuses until a box is among the operands', async () => {
  const { button, row } = await atHome();
  expect(button('Paint').title).toBe('selection-required');

  // A group is selected, but Paint fills boxes only.
  fireEvent.click(row('Group (Work, Done)'));
  expect(button('Paint').title).toBe('not-applicable');

  fireEvent.click(row('Start'));
  expect(button('Paint')).toBeEnabled();
});

it('paints with the color the app holds at the moment it runs', async () => {
  const { canvas, button, row, paintColor } = await atHome();
  fireEvent.click(row('Start'));
  fireEvent.click(button('Paint'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#ffeda0');

  // The action was registered once; the dep answers the new color on the next run.
  fireEvent.change(paintColor, { target: { value: '#bcbddc' } });
  fireEvent.click(button('Paint'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#bcbddc');

  // Each run is one undo entry.
  fireEvent.click(button('Undo'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#ffeda0');
});
