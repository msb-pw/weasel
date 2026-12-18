import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const components = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Parts that move a frame or a layout, which no hold stops. */
const FRAMES = new Set(['Bar/Bar.module.css', 'FloatingPanel/FloatingPanel.module.css', 'ResizeHandle/ResizeHandle.module.css', 'SpanStrip/SpanStrip.module.css']);

const sheets = readdirSync(components, { recursive: true, encoding: 'utf8' })
  .filter((f) => f.endsWith('.css') && !/\.(stories|test)\./.test(f) && !FRAMES.has(f));

// jsdom resolves no var(), so the text is what is checkable here; `GradientHandles.held.browser.test.tsx` sees one drawn.
it('takes every cursor that offers an edit through the shared held stylesheet', () => {
  expect(sheets).toContain('Slider/Slider.module.css');
  const bare = sheets.flatMap((f) =>
    [...readFileSync(join(components, f), 'utf8').matchAll(/cursor:\s*(?:grab|grabbing|move|crosshair|[a-z]+-resize)\s*[;}]/g)].map((m) => `${f}: ${m[0]}`));
  expect(bare).toEqual([]);
});
