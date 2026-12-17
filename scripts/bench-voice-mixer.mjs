#!/usr/bin/env node
// The generated voice processor (`packages/audio/src/worklet/voiceProcessor.gen.ts`), run in node as an
// AudioWorkletGlobalScope runs it: microseconds and bytes allocated per 128-frame quantum, for a bus of held voices
// under its limit, the same with a bar of notes booked ahead, and a stream of short notes. Each processor file given
// is timed in a process of its own, the files taking turns, and each run is one JSON line on stdout and in --out.
//
// The runs of 2026-12-16, before and after the voice limit moved in, are in scripts/bench-voice-mixer.runs.jsonl.
//
//   git show <sha>:packages/audio/src/worklet/voiceProcessor.gen.ts > before.gen.ts
//   node scripts/bench-voice-mixer.mjs --processor before=before.gen.ts \
//     --processor after=packages/audio/src/worklet/voiceProcessor.gen.ts
import { spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { cli } from './lib/help.mjs';

const { values } = cli(import.meta.url, {
  summary: 'Time and allocation per render quantum of the generated voice processor, each file given in turn.',
  options: {
    processor: { type: 'string', multiple: true, placeholder: '<label=path>', default: ['after=packages/audio/src/worklet/voiceProcessor.gen.ts'], description: 'a generated processor to time, and its name on the row' },
    runs: { type: 'string', placeholder: '<n>', default: '5', description: 'runs of each file' },
    out: { type: 'string', placeholder: '<file>', description: 'append the rows here too' },
    one: { type: 'boolean', description: 'time the one file given, here, and print its row' },
  },
});

const RATE = 48000;
const QUANTUM = 128;
const held = { pitch: 220, envelope: { attack: 1 } };
const note = (id, at, patch) => ({ kind: 'note', id, at, level: 0.5, pan: 0, rate: 1, detune: 0, patch });

/** A processor from generated source, and a step that renders one quantum. */
function load(path) {
  const source = JSON.parse(readFileSync(path, 'utf8').match(/voiceProcessorSource(?::\s*string)?\s*=\s*("(?:[^"\\]|\\.)*")/)[1]);
  let Processor = null;
  Object.assign(globalThis, {
    sampleRate: RATE,
    currentFrame: 0,
    AudioWorkletProcessor: class { port = { postMessage() {}, onmessage: null }; },
    registerProcessor: (_name, p) => { Processor = p; },
  });
  (0, eval)(source);
  return () => {
    const p = new Processor({ processorOptions: { limit: 32, steal: 'oldest' } });
    const outputs = [[new Float32Array(QUANTUM), new Float32Array(QUANTUM)]];
    globalThis.currentFrame = 0;
    return {
      post: (data) => p.port.onmessage({ data }),
      step() {
        p.process([], outputs);
        globalThis.currentFrame += QUANTUM;
      },
    };
  };
}

const CASES = {
  'one held voice': (p) => { p.post(note(1, 0, held)); },
  '16 held voices': (p) => { for (let i = 1; i <= 16; i += 1) p.post(note(i, 0, held)); },
  '8 held voices, 200 booked ahead': (p) => {
    for (let i = 1; i <= 8; i += 1) p.post(note(i, 0, held));
    for (let i = 9; i <= 208; i += 1) p.post(note(i, 1e6 + i, held));
  },
  // One 60 ms note every 8 quanta: about three sound at once.
  'short notes': (p) => {
    let id = 0;
    return (k) => {
      if (k % 8 !== 0) return;
      id += 1;
      p.post(note(id, (globalThis.currentFrame + 200) / RATE, { pitch: 220, duration: 50, envelope: { attack: 1, release: 10 } }));
    };
  },
};

function measure(make, setup) {
  const p = make();
  const each = setup(p) ?? (() => {});
  const blocks = (n) => {
    for (let k = 0; k < n; k += 1) {
      each(k);
      p.step();
    }
  };
  blocks(8000);
  const times = [];
  for (let r = 0; r < 9; r += 1) {
    const t0 = process.hrtime.bigint();
    blocks(4000);
    times.push(Number(process.hrtime.bigint() - t0) / 1000 / 4000);
  }
  globalThis.gc();
  const before = process.memoryUsage().heapUsed;
  blocks(4000);
  const bytes = (process.memoryUsage().heapUsed - before) / 4000;
  return { us: times.sort((a, b) => a - b)[4], bytes: Math.round(bytes) };
}

const files = values.processor.map((s) => {
  const at = s.indexOf('=');
  return { label: s.slice(0, at), path: s.slice(at + 1) };
});

if (values.one) {
  const make = load(files[0].path);
  const cases = Object.fromEntries(Object.entries(CASES).map(([name, setup]) => [name, measure(make, setup)]));
  console.log(JSON.stringify({ label: files[0].label, node: hostname().split('.')[0], runtime: process.version, cases }));
} else {
  for (let r = 0; r < Number(values.runs); r += 1) {
    for (const { label, path } of r % 2 ? [...files].reverse() : files) {
      // A young generation the allocation count cannot fill, so nothing is collected under it.
      const child = spawnSync(process.execPath, ['--expose-gc', '--max-semi-space-size=256', '--min-semi-space-size=256', import.meta.filename, '--one', '--processor', `${label}=${path}`], { encoding: 'utf8' });
      if (child.status !== 0) throw new Error(child.stderr);
      process.stdout.write(child.stdout);
      if (values.out) appendFileSync(values.out, child.stdout);
    }
  }
}
