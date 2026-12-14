import '@weasel-js/theme/tokens.css';
import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Stoat } from './Stoat';

afterEach(cleanup);

/** Stoat once its canvas has mounted, with a way to press on the canvas and to read the gesture log. */
async function mounted() {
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
  await expect.poll(() => reason('Delete')).toBe('selection-required');
  const rect = canvas.getBoundingClientRect();
  /** A mouse event at a CSS-pixel point on the canvas, with the primary button. */
  const pointer = (type: string, x: number, y: number, init: PointerEventInit = {}) => canvas.dispatchEvent(new PointerEvent(type, {
    bubbles: true, cancelable: true, pointerId: 1, pointerType: 'mouse', isPrimary: true,
    button: 0, buttons: type === 'pointerup' ? 0 : 1, clientX: rect.left + x, clientY: rect.top + y, ...init,
  }));
  const click = (x: number, y: number, init: PointerEventInit = {}) => {
    pointer('pointerdown', x, y, init);
    pointer('pointerup', x, y, init);
  };
  const list = view.getByRole('list', { name: 'Gestures' });
  /** The log's routes, newest first. */
  const routes = () => within(list).queryAllByRole('listitem').map((li) => li.textContent);
  /** The routes of the rows the typed route marks. */
  const marked = () => within(list).queryAllByRole('listitem').filter((li) => li.hasAttribute('data-match')).map((li) => li.textContent);
  const field = view.getByLabelText('Match route');
  const meaning = view.getByRole('status', { name: 'Route meaning' });
  return { canvas, pointer, click, routes, marked, field, meaning };
}

it('logs a press, then the click it became', async () => {
  const { click, routes } = await mounted();
  click(20, 300);
  await expect.poll(routes).toEqual(['[*:*] click', '[*:*] pointerDown']);
});

it('logs a press that travels as a drag, with no click', async () => {
  const { pointer, routes } = await mounted();
  pointer('pointerdown', 20, 300);
  for (let x = 22; x <= 40; x += 2) pointer('pointermove', x, 300);
  pointer('pointerup', 40, 300);
  await expect.poll(routes).toEqual(['[*:*] drag', '[*:*] pointerDown']);
});

it('counts repeated wheel turns on one row, and writes held modifiers into the route', async () => {
  const { canvas, click, routes } = await mounted();
  const rect = canvas.getBoundingClientRect();
  const wheel = () => canvas.dispatchEvent(new WheelEvent('wheel', {
    bubbles: true, cancelable: true, deltaY: 100, clientX: rect.left + 20, clientY: rect.top + 300,
  }));
  wheel();
  wheel();
  await expect.poll(routes).toEqual(['[*:*] wheel(down) ×2']);
  click(200, 300, { shiftKey: true });
  await expect.poll(routes).toEqual(['[*:*] click +shift', '[*:*] pointerDown +shift', '[*:*] wheel(down) ×2']);
});

it('marks the rows a typed route matches, holding modifiers strictly', async () => {
  const { click, routes, marked, field, meaning } = await mounted();
  click(20, 300);
  click(200, 300, { shiftKey: true });
  await expect.poll(() => routes().length).toBe(4);

  fireEvent.change(field, { target: { value: '[*:*] click' } });
  expect(marked()).toEqual(['[*:*] click']);
  fireEvent.change(field, { target: { value: '[*:*] click ?shift' } });
  expect(marked()).toEqual(['[*:*] click +shift', '[*:*] click']);

  fireEvent.change(field, { target: { value: 'click' } });
  expect(marked()).toEqual([]);
  expect(meaning.textContent).toContain('phase brackets required');
});
