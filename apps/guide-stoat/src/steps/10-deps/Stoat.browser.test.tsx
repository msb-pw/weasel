import '@weasel-js/theme/tokens.css';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { pixelAt } from '@weasel-js/core/testing/canvasPixels';
import { Stoat } from './Stoat';

afterEach(cleanup);

/** The color the canvas painted at a CSS-pixel point, as `#rrggbb`. */
function colorAt(canvas: HTMLCanvasElement, x: number, y: number): string {
  const dpr = canvas.width / canvas.getBoundingClientRect().width;
  const [r, g, b] = pixelAt(canvas, Math.round(x * dpr), Math.round(y * dpr));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Stoat at 100%, where a world unit is a CSS pixel, once the canvas has registered its actions. */
async function atHome() {
  const view = render(<Stoat />);
  const canvas = view.container.querySelector('canvas')!;
  const button = (name: string) => view.getByRole('button', { name });
  /** Why a button is disabled, or `null` for one that is not. The kit leaves a button that has a reason focusable,
   *  marked `aria-disabled` and described by the reason, so its tooltip can say why. */
  const reason = (name: string) => {
    const b = button(name) as HTMLButtonElement;
    if (b.disabled) return '';
    return b.getAttribute('aria-disabled') === 'true' ? b.getAttribute('aria-description') : null;
  };
  fireEvent.click(button('100%'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
  await expect.poll(() => reason('Delete')).toBe('selection-required');
  const list = view.getByRole('listbox', { name: 'Boxes' });
  const row = (name: string) => within(list).getByRole('option', { name });
  const paintColor = view.getByLabelText('Paint color');
  return { canvas, button, reason, row, paintColor };
}

it('refuses until a box is among the operands', async () => {
  const { reason, row } = await atHome();
  expect(reason('Paint')).toBe('selection-required');

  // A group is selected, but Paint fills boxes only.
  fireEvent.click(row('Group (Work, Done)'));
  expect(reason('Paint')).toBe('not-applicable');

  fireEvent.click(row('Start'));
  expect(reason('Paint')).toBeNull();
});

it('paints with the color the app holds at the moment it runs', async () => {
  const { canvas, button, row, paintColor } = await atHome();
  fireEvent.click(row('Start'));
  fireEvent.click(button('Paint'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#ffeda0');

  // The action was registered once; the dep answers the new color on the next run.
  // The picker reports each color it passes over as `input`, and its closing as a native `change`, which commits.
  fireEvent.input(paintColor, { target: { value: '#bcbddc' } });
  fireEvent(paintColor, new Event('change', { bubbles: true }));
  fireEvent.click(button('Paint'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#bcbddc');

  // Each run is one undo entry.
  fireEvent.click(button('Undo'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#ffeda0');
});
