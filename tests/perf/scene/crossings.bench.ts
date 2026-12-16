/**
 * What finding where cubics cross costs (`crossingsAmong`, behind every boolean on curves): curves that cross a great
 * deal, many that seldom do, ones that run beside each other, and loops. `found` is how many crossings each case has, and
 * `sum` the sum of their parameters, which a change meant to cost less and find the same leaves alone.
 *
 *   onto do --kind bench --solo --out crossings-ab -- node tests/perf/ab.mjs --base <sha> --packages geom --out crossings-ab -- npx vitest run --config tests/perf/vitest.scene-bench.config.ts tests/perf/scene/crossings.bench.ts
 */
import { it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus, hostname, loadavg } from 'node:os';
import { dirname } from 'node:path';
import { crossingsAmong, type CubicCrossing } from '../../../packages/geom/src/paths/crossingsAmong';
import type { CubicSegment } from '../../../packages/geom/src/paths/cubicContours';

const OUT = process.env.WEASEL_PERF_OUT ?? 'tests/perf/results/crossings.json';
const records: { case: string; unit: 'ms'; times: number[]; found: number; sum: string }[] = [];
const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const curve = (...c: CubicSegment['c']): CubicSegment => ({ c, line: false } as CubicSegment);

/** `n` cubics, each with its controls anywhere in a box `reach` wide placed anywhere in a field 1000 wide. */
function scattered(n: number, reach: number): CubicSegment[] {
  const r = rng(7);
  return Array.from({ length: n }, () => {
    const x = r() * (1000 - reach), y = r() * (1000 - reach);
    const at = () => r() * reach;
    return curve(x + at(), y + at(), x + at(), y + at(), x + at(), y + at(), x + at(), y + at());
  });
}

/** `n` arches of one shape, each a little off the last, so neighbors cross at a shallow angle. */
function shallow(n: number): CubicSegment[] {
  return Array.from({ length: n }, (_, i) => curve(i * 0.5, i * 0.02, 300 + i * 0.3, 400, 700 - i * 0.3, 400, 1000 - i * 0.5, i * 0.02));
}

/** `n` cubics that each cross themselves. */
function loops(n: number): CubicSegment[] {
  return Array.from({ length: n }, (_, i) => {
    const x = (i % 20) * 50, y = Math.floor(i / 20) * 50;
    return curve(x, y, x + 60, y + 40, x - 20, y + 40, x + 40, y);
  });
}

function run(name: string, segs: CubicSegment[], rounds: number): void {
  const times: number[] = [];
  let found: CubicCrossing[] = [];
  for (let i = 0; i < rounds + 3; i++) {
    const t0 = performance.now();
    found = crossingsAmong(segs);
    if (i >= 3) times.push(performance.now() - t0);
  }
  const sum = found.reduce((n, c) => n + c.s + c.t, 0).toFixed(6);
  records.push({ case: name, unit: 'ms', times, found: found.length, sum });
  console.log(`${name.padEnd(44)} median ${median(times).toFixed(3).padStart(9)} ms  found ${found.length}  sum ${sum}`);
}

it('cubic crossings', () => {
  run('200 cubics over one another', scattered(200, 1000), 15);
  run('20 cubics over one another', scattered(20, 1000), 100);
  run('2 cubics', scattered(2, 1000), 500);
  run('4,000 short cubics, few crossing', scattered(4000, 20), 20);
  run('60 arches at shallow angles', shallow(60), 20);
  run('400 loops', loops(400), 40);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ machine: { host: hostname(), cpu: cpus()[0]?.model, node: process.version, loadavg: loadavg() }, records }));
}, 600_000);
