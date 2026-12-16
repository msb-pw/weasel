import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MenuEntry } from '@weasel-js/menu';
import type { HudDrawCtx } from '../widget';
import { createMenuWidget } from './menuWidget';
import { menuTokens, outlineFace } from './menu.fixture';

/** Every layout the hud asks of the text package, by the text laid out. */
const laidOut = vi.hoisted(() => new Map<string, number>());
vi.mock('@weasel-js/text', async (original) => {
  const text = await original<typeof import('@weasel-js/text')>();
  return {
    ...text,
    cachedLayoutRuns: ((runs, ...rest) => {
      const key = runs.map((r) => r.text).join('');
      laidOut.set(key, (laidOut.get(key) ?? 0) + 1);
      return text.cachedLayoutRuns(runs, ...rest);
    }) as typeof text.cachedLayoutRuns,
  };
});

let dropFace: () => void;
beforeEach(async () => { dropFace = await outlineFace('Even', 0.5); laidOut.clear(); });
afterEach(() => dropFace());

const ctx = {
  dims: { width: 800, height: 4000 }, defaultFont: 'Even', color: () => undefined,
  tokens: menuTokens({ '--wzl-surface-popover': '#222', '--wzl-fg': '#eee', '--wzl-fg-muted': '#888', '--wzl-border': '#444' }),
} as never as HudDrawCtx;

describe('the hud keeps what it measured', () => {
  it('lays out each label of a 100-row menu once, however often it draws', () => {
    const labels = Array.from({ length: 100 }, (_, i) => `Layer ${i} – a row of its own`);
    const entries: MenuEntry[] = labels.map((label, i) => ({ kind: 'item', key: `k${i}`, label, run: () => {} }));
    const w = createMenuWidget({
      open: { seq: 1, source: 'pointer', client: { x: 10, y: 10 }, entries }, close: vi.fn(),
      toCanvas: (p) => p, canvasSize: () => ctx.dims, onChange: () => {},
    });
    w.draw(ctx);
    w.draw(ctx);
    expect(labels.map((l) => laidOut.get(l) ?? 0)).toEqual(labels.map(() => 1));
  });
});
