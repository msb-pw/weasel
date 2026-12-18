/**
 * What recording, undoing, redoing and saving cost: the history engine alone, and a scene's edits through it.
 *
 *   onto do --kind bench --solo -- node --expose-gc --import ./tests/perf/bench/node-hooks.mjs tests/perf/scene/history-walk.mjs
 *
 * It prints each case's median and writes every raw time to $WEASEL_PERF_OUT, a file, as {records: [{case, unit, times}]}.
 * Times are microseconds an op (an entry, for a walk).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const { createHistory } = await import('../../../packages/history/src/history.ts');
const { createScene } = await import('../../../packages/core/src/core/scene/scene.ts');

const N = 1000;
const ROUNDS = Number(process.env.HISTORY_ROUNDS ?? 60);
const WARMUP = 25;
const records = [];
const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

/** Time `run` over what `setup` makes afresh each round; `per` is how many ops one run does. */
const ONLY = process.env.HISTORY_ONLY?.split(',');
function time(name, per, setup, run) {
  if (ONLY && !ONLY.some((o) => name.includes(o))) return;
  const times = [];
  for (let i = -WARMUP; i < ROUNDS; i++) {
    const made = setup();
    if (i % 10 === 0) globalThis.gc?.();
    const t0 = performance.now();
    run(made);
    const took = performance.now() - t0;
    if (i >= 0) times.push((took * 1000) / per);
  }
  records.push({ case: name, unit: 'us', times });
  console.log(`${name.padEnd(46)} ${median(times).toFixed(4)} us`);
}

const each = (fn) => { for (let i = 0; i < N; i++) fn(i); };
const undoAll = (h) => { while (h.canUndo()) h.undo(); };
const redoAll = (h) => { while (h.canRedo()) h.redo(); };

// --- the engine alone, over ops that only count ---
let sink = 0;
const op = (key, n) => ({ name: 'n', args: { key, n }, coalesceKey: key, apply: () => { sink += n; }, invert: () => op(key, -n) });
const engine = (size, coalesced) => {
  const h = createHistory(undefined, { coalesceWindowMs: coalesced ? 1e9 : 0 });
  each((i) => {
    const batch = (n) => Array.from({ length: size }, (_, k) => op(`k${i}-${k}`, n));
    h.applyOps(batch(1), 'edit');
    if (coalesced) h.applyOps(batch(2), 'edit');
    h.seal();
  });
  return h;
};
time('engine: apply, 1 op', N, () => createHistory(undefined), (h) => each((i) => h.apply(op('k', i), 'edit')));
for (const [name, size, coalesced] of [['1 op', 1, false], ['20 ops', 20, false], ['1 op, coalesced', 1, true], ['20 ops, coalesced', 20, true]]) {
  time(`engine: undo, ${name}`, N, () => engine(size, coalesced), undoAll);
  time(`engine: redo, ${name}`, N, () => { const h = engine(size, coalesced); undoAll(h); return h; }, redoAll);
}
time('engine: serialize, 1 op', N, () => engine(1, false), (h) => h.serialize());

// --- a scene ---
const pose = (i) => ({ x: i, y: 2, width: 3, height: 4 });
const spec = (i) => ({ id: `n${i}`, kind: 'mark', layer: 'main', pose: pose(i), data: { n: i } });
const blank = (options = {}) => createScene({ systemLayers: [{ id: 'main' }], ...options });
const filled = (options) => { const s = blank(options); s.untracked(() => each((i) => s.add(spec(i)))); return s; };
const added = () => { const s = blank(); each((i) => s.add(spec(i))); return s; };
const moved = (options) => { const s = filled(options); each((i) => s.setPose(`n${i}`, pose(i + 1))); return s; };
const removed = (from = filled) => { const s = from(); each((i) => s.remove(`n${i}`)); return s; };
const nudged = () => {
  const s = filled({ coalesceWindowMs: 1e9 });
  each((i) => { s.setPose(`n${i}`, pose(i + 1)); s.setPose(`n${i}`, pose(i + 2)); });
  return s;
};
const undone = (make) => () => { const s = make(); undoAll(s); return s; };

time('scene: add', N, blank, (s) => each((i) => s.add(spec(i))));
time('scene: add, in one batch', N, blank, (s) => s.batch('add', () => each((i) => s.add(spec(i)))));
time('scene: add, untracked', N, blank, (s) => s.untracked(() => each((i) => s.add(spec(i)))));
time('scene: setPose', N, filled, (s) => each((i) => s.setPose(`n${i}`, pose(i + 1))));
time('scene: remove', N, filled, (s) => each((i) => s.remove(`n${i}`)));
time('scene: remove, of recorded adds', N, added, (s) => each((i) => s.remove(`n${i}`)));
for (const [name, make] of [['add', added], ['setPose', moved], ['setPose, coalesced', nudged], ['remove', removed]]) {
  time(`scene: undo ${name}`, N, make, undoAll);
  time(`scene: redo ${name}`, N, undone(make), redoAll);
}
for (const [name, make] of [['adds', added], ['setPoses', moved], ['removes', removed], ['removes, undone', undone(removed)]]) {
  time(`scene: serializeHistory, ${name}`, N, make, (s) => s.serializeHistory());
}
for (const [name, make] of [['adds', added], ['setPoses', moved]]) {
  time(`scene: restoreHistory, ${name}`, N, () => { const s = make(); return { s, saved: JSON.parse(JSON.stringify(s.serializeHistory())) }; },
    ({ s, saved }) => s.restoreHistory(saved));
}
if (Number.isNaN(sink)) console.log(sink);

const out = process.env.WEASEL_PERF_OUT;
if (out) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ records }));
}
