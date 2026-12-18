/**
 * What ui-logic's measures cost, and a HUD's menu, list and button drawn through them, reading left to right.
 *
 *   onto do --kind bench --solo -- node --expose-gc --import ./tests/perf/bench/node-hooks.mjs tests/perf/scene/ui-measures.mjs
 *
 * It prints each case's median and writes every raw time to $WEASEL_PERF_OUT, a file, as {records: [{case, unit, times}]}.
 * Times are microseconds a call.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const { measureButton, measureMenuPanel, measureRowList, UNBOUNDED, fixedWidth } = await import('../../../packages/ui-logic/src/index.ts');
const { hudMeasureEnv } = await import('../../../packages/hud/src/measureEnv.ts');
const { hudButton } = await import('../../../packages/hud/src/widgets/button.ts');
const { hudItemList } = await import('../../../packages/hud/src/widgets/list/drawList.ts');
const { panelCommands } = await import('../../../packages/hud/src/menu/panelCommands.ts');
const { resolveTheme, weaselTheme } = await import('../../../packages/theme/src/index.ts');

const ROUNDS = Number(process.env.MEASURE_ROUNDS ?? 200);
const CALLS = 300;
const WARMUP = 60;
const records = [];
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

let sink = 0;
function time(name, call, calls = CALLS) {
  const times = [];
  for (let i = -WARMUP; i < ROUNDS; i++) {
    if (i % 50 === 0) globalThis.gc?.();
    const t0 = performance.now();
    for (let k = 0; k < calls; k++) sink += call() ? 1 : 0;
    const took = performance.now() - t0;
    if (i >= 0) times.push((took * 1000) / calls);
  }
  records.push({ case: name, unit: 'us', times });
  console.log(`${name.padEnd(40)} ${median(times).toFixed(4)} us`);
}

const tokens = resolveTheme(weaselTheme);
const ctx = { dims: { width: 800, height: 600 }, defaultFont: 'D', color: () => '#000000', tokens };
const plain = { token: (n) => tokens[n], text: (t, f) => ({ width: t.length * f.size * 0.5, ascent: f.size * 0.8, descent: f.size * 0.2 }) };
const hud = hudMeasureEnv(ctx);

const button = { label: 'Save as', leadingIcon: 'a', trailingIcon: 'b' };
const rows = Array.from({ length: 30 }, (_, i) => ({ id: `r${i}`, label: `Layer ${i}`, leadingWidth: 12, trailingWidth: 20 }));
const cuts = { names: ['r5', 'r10', 'r20'], editable: true, label: () => 'cut' };
const menu = { rows: Array.from({ length: 20 }, (_, i) => (i % 5 === 4 ? { kind: 'separator' } : { kind: 'row', label: `Command ${i}`, trailing: '⌘K' })) };
const entries = Array.from({ length: 20 }, (_, i) => (i % 5 === 4 ? { kind: 'separator', key: `s${i}` }
  : { kind: 'item', key: `i${i}`, label: `Command ${i}`, shortcut: 'K', run: () => {} }));
const press = { held: false, hovered: false };

time('measureButton', () => measureButton(button, UNBOUNDED, plain), 3000);
time('measureButton, hud env', () => measureButton(button, UNBOUNDED, hud), 2000);
time('measureRowList, 30 rows', () => measureRowList({ rows }, fixedWidth(240), plain));
time('measureRowList, 30 rows with cuts', () => measureRowList({ rows, cuts, head: () => 'Group' }, fixedWidth(240), plain));
time('measureRowList, 30 rows in a line', () => measureRowList({ rows, axis: 'x' }, UNBOUNDED, plain));
time('measureRowList, empty', () => measureRowList({ rows: [] }, fixedWidth(240), plain), 3000);
time('measureMenuPanel, 20 rows', () => measureMenuPanel(menu, UNBOUNDED, plain));
time('hud button draw', () => hudButton.draw({ label: 'Save as', press }, { bounds: { x: 0, y: 0, width: 120, height: 28 }, ctx }), 1000);
time('hud list draw, 30 rows', () => hudItemList.draw(
  { rows, mode: 'listbox', active: null, hover: null, ring: false }, { bounds: { x: 0, y: 0, width: 240, height: 900 }, ctx }), 50);
time('hud menu panel draw, 20 rows', () => panelCommands(ctx, { x: 0, y: 0, width: 240, height: 420 }, entries, 2), 50);
if (Number.isNaN(sink)) console.log(sink);

const out = process.env.WEASEL_PERF_OUT;
if (out) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ records }));
}
