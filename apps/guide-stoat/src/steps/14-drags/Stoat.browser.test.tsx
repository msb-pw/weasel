import '@weasel-js/theme/tokens.css';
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

type At = { x: number; y: number };

/** Start's fill. */
const START = '#9ecae1';
/** On Start, clear of its label's text. */
const ON_START = { x: 60, y: 110 };
/** Inside Start's opening place, near its top-left corner. */
const START_CORNER = { x: 60, y: 50 };
/** Start's bottom-right corner, where the kit's resize handle sits once it is selected. */
const START_HANDLE = { x: 160, y: 120 };

/** Stoat at 100%, where a world unit is a CSS pixel, with ways to drag on the canvas and read the history. */
async function atHome() {
  const view = render(<Stoat />);
  const canvas = view.container.querySelector('canvas')!;
  const button = (name: string) => view.getByRole('button', { name });
  fireEvent.click(button('100%'));
  await expect.poll(() => colorAt(canvas, START_CORNER.x, START_CORNER.y)).toBe(START);
  const rect = canvas.getBoundingClientRect();
  const pointer = (type: string, at: At) => canvas.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true,
    button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: rect.left + at.x, clientY: rect.top + at.y,
  }));
  const click = (at: At) => {
    pointer('pointerdown', at);
    pointer('pointerup', at);
  };
  /** Presses at `from` and moves in steps to `to`, holding the button. */
  const press = (from: At, to: At) => {
    pointer('pointerdown', from);
    for (let i = 1; i <= 10; i++) {
      pointer('pointermove', { x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 });
    }
  };
  const drag = (from: At, to: At) => {
    press(from, to);
    pointer('pointerup', to);
  };
  const history = within(view.getByRole('listbox', { name: 'History' }));
  const entries = () => history.getAllByRole('option').map((option) => option.textContent);
  // The kit's select is a button named for its value and its label; its list opens in a layer over the page.
  const useOwnMove = () => {
    fireEvent.click(view.getByRole('button', { name: /Drag with$/ }));
    fireEvent.click(within(document.body).getByRole('option', { name: "Boxes' own move" }));
  };
  const color = (at: At) => colorAt(canvas, at.x, at.y);
  return { click, press, pointer, drag, entries, useOwnMove, color };
}

it("previews Boxes' own move without writing, then writes it as one undo entry", async () => {
  const { click, press, pointer, entries, useOwnMove, color } = await atHome();
  useOwnMove();
  click(ON_START);
  const before = entries();
  const to = { x: ON_START.x, y: ON_START.y + 150 };
  press(ON_START, to);
  // Mid-drag the preview has taken Start from its place, and history holds nothing new.
  await expect.poll(() => color(START_CORNER)).toBe(BACKDROP);
  expect(entries()).toEqual(before);

  pointer('pointerup', to);
  await expect.poll(entries).toEqual([...before, 'Move']);
  await expect.poll(() => color({ x: START_CORNER.x, y: START_CORNER.y + 150 })).toBe(START);
  expect(color(START_CORNER)).toBe(BACKDROP);
});

it('puts the box back and writes nothing when Escape cancels the drag', async () => {
  const { click, press, pointer, entries, useOwnMove, color } = await atHome();
  useOwnMove();
  click(ON_START);
  const before = entries();
  const to = { x: ON_START.x, y: ON_START.y + 150 };
  press(ON_START, to);
  await expect.poll(() => color(START_CORNER)).toBe(BACKDROP);

  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
  pointer('pointerup', to);
  await expect.poll(() => color(START_CORNER)).toBe(START);
  expect(entries()).toEqual(before);
});

it("moves an unselected box with the kit's move, as one undo entry", async () => {
  const { drag, entries, color } = await atHome();
  const before = entries();
  drag(ON_START, { x: ON_START.x, y: ON_START.y + 150 });
  await expect.poll(() => entries().length).toBe(before.length + 1);
  await expect.poll(() => color({ x: START_CORNER.x, y: START_CORNER.y + 150 })).toBe(START);
  expect(color(START_CORNER)).toBe(BACKDROP);
});

it("resizes from the kit's handle, held to the minimum size by clampMinSize", async () => {
  const { click, drag, entries, color } = await atHome();
  const unselected = color(START_HANDLE);
  click(ON_START);
  // The handles are drawn on a later frame than the click, and a press lands on a handle only once it is there.
  await expect.poll(() => color(START_HANDLE)).not.toBe(unselected);
  const before = entries();
  // Unclamped, this drag would leave Start 20 by 20; the behavior holds it at 60 by 40, its top-left corner fixed.
  drag(START_HANDLE, { x: 60, y: 60 });
  await expect.poll(() => entries().length).toBe(before.length + 1);
  await expect.poll(() => color({ x: 140, y: 105 })).toBe(BACKDROP);
  expect(color({ x: 50, y: 70 })).toBe(START);
});
