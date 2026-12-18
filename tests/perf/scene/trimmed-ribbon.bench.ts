/**
 * What a stroke too large to batch costs to draw on the CPU, trimmed and not: the renderer against a context that only
 * records, so nothing is timed on a GPU. A trim tween moves its trim each frame over a ribbon built once; "first draw"
 * builds the ribbon. `commands` is the draw calls of the last frame.
 *
 *   onto do --kind bench --solo --out trim-ab -- node tests/perf/ab.mjs --base <sha> --packages stroke,renderer --out trim-ab -- npx vitest run --config tests/perf/vitest.scene-bench.config.ts tests/perf/scene/trimmed-ribbon.bench.ts
 */
import { it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus, hostname, loadavg } from 'node:os';
import { dirname } from 'node:path';
import { PATH_L, PATH_M, type PolygonPath } from '@weasel-js/geom';
import type { CommandStroke } from '@weasel-js/paint';
import { WeaselRenderer } from '@weasel-js/renderer';
import { createGLRecorder } from '@weasel-js/renderer/testing/glRecorder';

const OUT = process.env.WEASEL_PERF_OUT ?? 'tests/perf/results/trimmed-ribbon.json';
const records: { case: string; unit: 'ms'; times: number[]; draws: number }[] = [];
const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

/** `subpaths` waves of `anchors` points each, one under another. */
function waves(subpaths: number, anchors: number): PolygonPath {
  const n = subpaths * anchors;
  const commands = new Uint8Array(n).fill(PATH_L);
  const coords = new Float32Array(n * 2);
  for (let s = 0; s < subpaths; s++) {
    commands[s * anchors] = PATH_M;
    for (let i = 0; i < anchors; i++) {
      coords[(s * anchors + i) * 2] = i * (800 / anchors);
      coords[(s * anchors + i) * 2 + 1] = s * (500 / subpaths) + 60 + Math.sin(i / 20) * 40;
    }
  }
  return { kind: 'polygon', commands, coords, fillRule: 'nonzero' };
}

const OPAQUE: CommandStroke = { width: 6, cap: 'round', paint: { color: '#204080' } };
const CLEAR: CommandStroke = { ...OPAQUE, paint: { color: '#204080', opacity: 0.5 } };

function run(name: string, pathOf: () => PolygonPath, stroke: CommandStroke, trimmed: boolean, frames: number): void {
  const recorder = createGLRecorder();
  const r = new WeaselRenderer({ gl: recorder.gl, width: 800, height: 600, dpr: 1 });
  const times: number[] = [];
  let draws = 0;
  for (let f = 0; f < frames + 20; f++) {
    recorder.reset();
    const path = pathOf();
    const end = 0.2 + 0.75 * ((f % 60) + 1) / 60;
    const t0 = performance.now();
    r.render([{ kind: 'path', path, stroke: trimmed ? { ...stroke, trim: { start: end / 4, end } } : stroke }]);
    if (f >= 20) times.push(performance.now() - t0);
    draws = recorder.calls.filter((c) => /^draw(Elements|Arrays)/.test(c.name)).length;
  }
  r.dispose();
  records.push({ case: name, unit: 'ms', times, draws });
  console.log(`${name.padEnd(56)} median ${median(times).toFixed(4).padStart(9)} ms  draws ${draws}`);
}

it('trimmed ribbons', () => {
  for (const [shape, subpaths, anchors] of [['one subpath, 1,000 anchors', 1, 1000], ['200 subpaths of 20', 200, 20]] as const) {
    const kept = waves(subpaths, anchors);
    for (const [paint, stroke] of [['opaque', OPAQUE], ['translucent', CLEAR]] as const) {
      run(`${shape}, ${paint}: untrimmed`, () => kept, stroke, false, 400);
      run(`${shape}, ${paint}: a trim tween`, () => kept, stroke, true, 400);
    }
    run(`${shape}: untrimmed, first draw`, () => waves(subpaths, anchors), OPAQUE, false, 100);
    run(`${shape}: trimmed, first draw`, () => waves(subpaths, anchors), OPAQUE, true, 100);
  }
  const small = waves(1, 40);
  run('40 anchors, which the batch takes: a trim tween', () => small, OPAQUE, true, 400);
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ machine: { host: hostname(), cpu: cpus()[0]?.model, node: process.version, loadavg: loadavg() }, records }));
}, 600_000);
