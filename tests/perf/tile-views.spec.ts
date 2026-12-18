/**
 * A zoom and pan over a backdrop of 100k nodes through each kind of view of a scene: the main canvas's
 * path, a detached `<SceneViewCanvas>` and a worker-painted one, live and tiled. `ab.mjs` runs it against
 * two versions of core's sources; on one from before detached views could tile, "tiles asked for" is a
 * live view. `WEASEL_DEV_SOURCE` serves the packages from source, so that core is loaded once.
 *
 *   onto do --kind bench --solo --gui --out tile-views-ab -- node tests/perf/ab.mjs --base <sha> \
 *     --packages core,tiles,parallax --out tile-views-ab -- env WEASEL_DEV_SOURCE=1 npx playwright test --config tests/perf/playwright.config.ts tile-views
 *
 * Writes `{ records }` to `$WEASEL_PERF_OUT`, or to `tests/perf/results/tile-views.json`.
 * `WEASEL_PERF_NODES` and `WEASEL_PERF_ZOOM_FRAMES` size it. This reports; it does not gate.
 */
import { expect, test } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isolate } from './lib/isolate';
import type { TileViewsOptions, TileViewsRecord } from './lib/tileViews.page';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.env.WEASEL_PERF_OUT ?? resolve(here, 'results/tile-views.json');
const OPTIONS: TileViewsOptions = {
  nodes: Number(process.env.WEASEL_PERF_NODES) || 100_000, width: 1280, height: 800, dpr: 2,
  zoom: Number(process.env.WEASEL_PERF_ZOOM_FRAMES) || 300, pan: 100,
};

test.setTimeout(1_800_000);

test('a zoom through a main, a detached and a worker view, live and tiled', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
    else if (m.text().startsWith('tile-views')) console.log(m.text());
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  await isolate(page);
  // An isolated page refuses a worker whose script does not ask for isolation too.
  await page.route(/sceneRender\.worker\.ts/, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'cross-origin-embedder-policy': 'credentialless' } });
  });
  const url = `/weasel/@fs${resolve(here, 'lib/tileViews.page.ts')}`;
  const open = async () => {
    await page.goto('/weasel/#animation');
    await page.waitForSelector('canvas');
  };
  // The first import can make the dev server optimize a dependency and reload the page: let it, then start again.
  await open();
  await page.evaluate((u) => import(/* @vite-ignore */ u), url).catch(() => {});
  await page.waitForTimeout(3000);
  await open();
  const records: TileViewsRecord[] = await page.evaluate(async ([u, o]) => {
    const { runTileViews } = await import(/* @vite-ignore */ u) as typeof import('./lib/tileViews.page');
    return runTileViews(o);
  }, [url, OPTIONS] as const);
  expect(errors, `page errors:\n${errors.join('\n')}`).toEqual([]);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ host: hostname(), options: OPTIONS, records }));
});
