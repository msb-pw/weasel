import { cleanup, fireEvent, render, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { pixelAt } from '@weasel-js/core/testing/canvasPixels';
import { Boxes } from './Boxes';

// The browser's own download and file picker can't be driven from a test: Save hands its file here, and Open gets it back.
const disk = vi.hoisted(() => ({ file: null as Blob | null }));
vi.mock('@weasel-js/storage', async (original) => ({
  ...await original<typeof import('@weasel-js/storage')>(),
  downloadBlob: (blob: Blob) => { disk.file = blob; },
  pickFile: async () => (disk.file ? new File([disk.file], 'boxes.json') : null),
}));

afterEach(() => {
  cleanup();
  disk.file = null;
});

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
  // The history list's rows share their labels with the buttons that made them ("Paint", "Undo"); skip them.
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
  const status = view.getByRole('status', { name: 'File status' });
  const grid = view.getByLabelText<HTMLSelectElement>('Grid');
  return { canvas, button, row, status, grid };
}

it('reopens a saved file with the history it was saved with', async () => {
  const { canvas, button, row, status } = await atHome();
  fireEvent.click(row('Start'));
  fireEvent.click(button('Paint'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#ffeda0');
  fireEvent.click(button('Save'));
  expect(disk.file).not.toBeNull();

  // Undone after saving: Open brings the painted box back.
  fireEvent.click(button('Undo'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
  fireEvent.click(button('Open'));
  await expect.poll(() => status.textContent).toBe('Opened boxes.json, history restored');
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#ffeda0');

  // Loading cleared the history, so this undo steps the restored one.
  fireEvent.click(button('Undo'));
  await expect.poll(() => colorAt(canvas, 60, 50)).toBe('#9ecae1');
});

it('carries the grid spacing in the document', async () => {
  const { button, status, grid } = await atHome();
  expect(grid.value).toBe('20');
  fireEvent.change(grid, { target: { value: '50' } });
  expect(grid.value).toBe('50');
  fireEvent.click(button('Save'));

  fireEvent.change(grid, { target: { value: '10' } });
  expect(grid.value).toBe('10');
  fireEvent.click(button('Open'));
  await expect.poll(() => status.textContent).toBe('Opened boxes.json, history restored');
  expect(grid.value).toBe('50');
});
