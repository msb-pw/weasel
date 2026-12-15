/** Counterexamples `edges.pbt.test.ts` and `zones.pbt.test.ts` found in window zones, kept as plain cases. */
import { describe, expect, it } from 'vitest';
import { createWindow } from './window';
import { DEFAULT_WINDOW_METRICS, zoneAt } from './zones';

describe('window zones, shrunk', () => {
  it('names no zone for a point that is not finite, so a window lands none', () => {
    const b = { x: 0, y: 0, width: 200, height: 150 };
    expect(zoneAt(b, DEFAULT_WINDOW_METRICS, Number.NaN, Number.NaN)).toBeNull();
    expect(zoneAt(b, DEFAULT_WINDOW_METRICS, 10, Number.NaN)).toBeNull();
    expect(createWindow({ id: 'w', ...b, title: 'w' }).hitTest(Number.NaN, 30)).toBe(false);
  });

  it('ends a close box that falls mid-pixel at its own foot, so the pixel whose center lies there is titlebar', () => {
    const m = { titleH: 12, edge: 4, closeSize: 9, grip: 8 };
    const b = { x: -499, y: -7, width: 68, height: 17 };
    // The box runs from 1.5 to 10.5 below the window's top.
    expect(zoneAt(b, m, b.x + 55.5, b.y + 9.5)).toBe('close');
    expect(zoneAt(b, m, b.x + 55.5, b.y + 10.5)).toBe('title');
  });
});
