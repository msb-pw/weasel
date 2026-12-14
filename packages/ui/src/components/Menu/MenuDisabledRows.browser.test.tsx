import '@weasel-js/theme/tokens.css';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import type { MenuEntry } from '@weasel-js/menu';
import { OpenPanels } from './ContextMenuHost';

afterEach(cleanup);

const ENTRIES: MenuEntry[] = [
  { kind: 'item', key: 'all', label: 'Select All', run: () => {} },
  { kind: 'item', key: 'cut', label: 'Cut', run: () => {}, disabled: true, disabledReason: 'Nothing to cut' },
  { kind: 'item', key: 'copy', label: 'Copy', run: () => {}, disabled: true, disabledReason: 'Nothing to copy' },
  { kind: 'separator', key: 's' },
  { kind: 'item', key: 'paint', label: 'Paint', run: () => {}, disabled: true, disabledReason: 'Nothing to paint' },
];

const row = (name: string) => screen.getByRole('menuitem', { name });
const fill = (name: string) => getComputedStyle(row(name)).backgroundColor;
const NONE = 'rgba(0, 0, 0, 0)';
/** The text of each tooltip on screen, less one fading out. */
const shown = () => screen.queryAllByRole('tooltip').filter((t) => !t.hasAttribute('data-exiting')).map((t) => t.textContent);
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

function openMenu() {
  render(<OpenPanels open={{ seq: 1, entries: ENTRIES, client: { x: 20, y: 20 }, source: 'pointer' }} close={() => {}} />);
}

it('paints no highlight behind a disabled row the pointer is over, and paints one the keys moved to', async () => {
  openMenu();
  await userEvent.hover(row('Select All'));
  expect(fill('Select All')).not.toBe(NONE);
  await userEvent.hover(row('Cut'));
  expect(row('Cut')).toHaveAttribute('data-highlighted');
  expect(fill('Cut')).toBe(NONE);
  // The pointer stays on Cut while the keys move on, so the row they reach is not under it.
  act(() => { fireEvent.keyDown(screen.getByRole('menu'), { key: 'ArrowDown' }); });
  expect(row('Copy')).toHaveAttribute('data-highlighted');
  expect(fill('Copy')).not.toBe(NONE);
});

it('hands the callout from one disabled row to the next without closing it, across a separator too', async () => {
  openMenu();
  await userEvent.hover(row('Cut'));
  await screen.findByRole('tooltip', undefined, { timeout: 2000 });
  expect(shown()).toEqual(['Nothing to cut']);
  const closed: string[] = [];
  const watch = new MutationObserver(() => { if (shown().length === 0) closed.push('closed'); });
  watch.observe(document.body, { childList: true, subtree: true, attributes: true });

  await userEvent.hover(row('Copy'));
  await frame();
  expect(shown()).toEqual(['Nothing to copy']);
  expect(closed).toEqual([]);

  // Over the separator no row is highlighted, so the callout closes; the next row's opens again at once. Moved by
  // events rather than userEvent: each hover is a round trip to the browser, which on a loaded node outlasts WARM_MS.
  act(() => { fireEvent.pointerMove(screen.getByRole('separator'), { clientX: 30, clientY: 30 }); });
  expect(shown()).toEqual([]);
  act(() => { fireEvent.pointerMove(row('Paint'), { clientX: 30, clientY: 40 }); });
  await frame();
  expect(shown()).toEqual(['Nothing to paint']);
  watch.disconnect();
});
