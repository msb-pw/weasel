/**
 * What a click costs over text, whose index boxes hold the lines that run out of each text box, and over rects, which
 * have none: the pick that builds the index, one through it, the one after an edit, and a walk with no index. `hits` is
 * what the last pick answered, summed.
 *
 *   onto do --kind bench --solo --out pick-ab -- node tests/perf/ab.mjs --base <sha> --packages core,text-tools,editing --out pick-ab -- npx vitest run --config tests/perf/vitest.scene-bench.config.ts tests/perf/scene/text-pick.bench.ts
 */
import { it, vi } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus, hostname, loadavg } from 'node:os';
import { dirname } from 'node:path';
import { createScene, registerFont, registerNodeShape, type NodeId, type Scene } from '@weasel-js/core';
import { TEXT_PAINTER } from '@weasel-js/text-tools';
import { pickWalk, scenePickSource } from 'canvas/pickWalk';
import { scenePointQuery } from 'canvas/SceneCanvas/scenePointQuery';
import { AUTO_POSE_DESCRIPTOR } from 'core/geometry/autoPoseDescriptor';
import { benchFontJson } from '../bench/fixtures';

type Pose = { x: number; y: number; width: number; height: number };
type Doc = Scene<Record<string, unknown>, 'main', Pose>;

const OUT = process.env.WEASEL_PERF_OUT ?? 'tests/perf/results/text-pick.json';
const N = 10_000, SIDE = 100, PITCH = 60;
const records: { case: string; unit: 'ms'; times: number[]; hits: number }[] = [];
const median = (xs: readonly number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

const KINDS = {
  rects: () => ({ shape: 'rect', fill: { paint: { kind: 'solid', color: '#336699' } } }),
  'text inside its box': (i: number) => ({ text: `Label ${i}`, style: { fontFamily: 'inter', fontSize: 8 } }),
  'text past its box': (i: number) => ({ text: `Label ${i} on lines that run on`, style: { fontFamily: 'inter', fontSize: 12 } }),
};

function docOf(data: (i: number) => object): Doc {
  const specs = Array.from({ length: N }, (_, i) => ({
    id: `n${i}` as NodeId, kind: 'mark', layer: 'main', data: data(i),
    pose: { x: (i % SIDE) * PITCH, y: Math.floor(i / SIDE) * PITCH, width: 50, height: 20 },
  }));
  return createScene({ systemLayers: [{ id: 'main' }], initial: specs as never }) as unknown as Doc;
}

/** A click a few units into the box of the `i`th node asked about. */
function click(scene: Doc, i: number, indexed: boolean): number {
  const at = (i * 7919) % N;
  const q = scenePointQuery<Pose>(AUTO_POSE_DESCRIPTOR, true, 4)((at % SIDE) * PITCH + 5, Math.floor(at / SIDE) * PITCH + 6, { x: 1, y: 1 });
  return pickWalk(scenePickSource(scene, indexed ? { index: { descriptor: AUTO_POSE_DESCRIPTOR } } : {}), q).length;
}

function timed(name: string, rounds: number, setup: (i: number) => (() => number)): void {
  const times: number[] = [];
  let hits = 0;
  for (let i = 0; i < rounds; i++) {
    const run = setup(i);
    const t0 = performance.now();
    hits += run();
    times.push(performance.now() - t0);
  }
  records.push({ case: name, unit: 'ms', times, hits });
  console.log(`${name.padEnd(52)} median ${median(times).toFixed(4).padStart(9)} ms  hits ${hits}`);
}

it('picks over text', async () => {
  const atlas = benchFontJson();
  vi.stubGlobal('fetch', (url: string) => Promise.resolve(url.endsWith('.json')
    ? { ok: true, json: () => Promise.resolve(atlas) }
    : { ok: true, blob: () => Promise.resolve(new Blob([new Uint8Array(4)], { type: 'image/png' })) }));
  vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width: 512, height: 512, close: () => {} }));
  await registerFont('inter', {}, '/fonts/inter.json', '/fonts/inter.png');
  registerNodeShape(TEXT_PAINTER);
  for (const [kind, data] of Object.entries(KINDS)) {
    timed(`10k ${kind}: the first pick, in a document just opened`, 8, (i) => {
      const s = docOf(data);
      return () => click(s, i, true);
    });
    timed(`10k ${kind}: the pick that builds the index`, 8, (i) => {
      const s = docOf(data);
      click(s, i, true);
      return () => click(s, i, true);
    });
    const s = docOf(data);
    click(s, 0, true);
    click(s, 0, true);
    timed(`10k ${kind}: a pick through it`, 1000, (i) => () => click(s, i, true));
    timed(`10k ${kind}: the pick after moving one node`, 200, (i) => {
      const id = `n${(i * 31) % N}` as NodeId;
      s.setPose(id, { ...s.get(id)!.pose, x: s.get(id)!.pose.x + 1 });
      return () => click(s, i, true);
    });
    timed(`10k ${kind}: a pick with no index`, 40, (i) => () => click(s, i, false));
  }
  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, JSON.stringify({ machine: { host: hostname(), cpu: cpus()[0]?.model, node: process.version, loadavg: loadavg() }, records }));
}, 900_000);
