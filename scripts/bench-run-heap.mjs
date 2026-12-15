#!/usr/bin/env node
// The main process's heap through a run of every project but `browser` in one vitest process, the way a fleet run's
// `-rest` part runs them: heap after GC at the counts --gc names and at the end, the peak heapUsed and the file it
// came during, wall and CPU time, and, at each count --snap names, what vite's module graphs hold
// (`scripts/heap-module-graphs.mjs`), the snapshot deleted once read. The run's log, its heap.log and one JSON line
// go to --out as it finishes; keep the rows in scripts/bench-run-heap.runs.jsonl.
//
//   node scripts/bench-run-heap.mjs --label before --snap 2500,4500 --out .bench/run-heap
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cpus, hostname, totalmem } from 'node:os';
import { dirname, join } from 'node:path';
import { getHeapStatistics } from 'node:v8';
import { cli } from './lib/help.mjs';

const { values } = cli(import.meta.url, {
  summary: "The main process's heap, wall time and CPU time through a run of every project but `browser` in one vitest process. Each run's log, heap.log and one JSON line go to --out.",
  options: {
    label: { type: 'string', placeholder: '<text>', default: 'run', description: 'what this run measures, recorded on its row' },
    heap: { type: 'string', placeholder: '<MB|default>', default: 'default', description: "the run's --max-old-space-size, or `default` for node's own limit" },
    gc: { type: 'string', placeholder: '<n,n>', default: '500,2500,4500', description: 'file counts after which to collect garbage and log the heap left' },
    snap: { type: 'string', placeholder: '<n,n>', default: '', description: "file counts after which to snapshot the heap and read its module graphs" },
    node: { type: 'string', placeholder: '<name>', default: hostname().split('.')[0], description: 'the node name recorded on the row' },
    out: { type: 'string', placeholder: '<dir>', default: '.bench/run-heap', description: 'where logs and runs.jsonl go' },
  },
});

const root = join(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
const pkg = require.resolve('vitest/package.json');
const VITEST = join(dirname(pkg), require(pkg).bin.vitest);
const runLine = readFileSync(join(root, '.onto/tests'), 'utf8').split('\n').find((l) => l.startsWith('run:'));
const projects = [...runLine.matchAll(/--project=(\S+)/g)].map((m) => m[1]).filter((p) => p !== 'browser');

const id = `${values.node}-${values.label}-${new Date().toISOString().replace(/[:.]/g, '-')}`;
const dir = join(values.out, id);
mkdirSync(dir, { recursive: true });
const heapFlag = values.heap === 'default' ? [] : [`--max-old-space-size=${values.heap}`];
const argv = [...heapFlag, '--expose-gc', VITEST, 'run', '--reporter=default', '--reporter=./scripts/heap-probe-reporter.mjs', ...projects.map((p) => `--project=${p}`)];
const env = { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', HEAP_OUT: dir, HEAP_GC_AT: values.gc, HEAP_SNAP_AT: values.snap };

console.log(`bench-run-heap: ${values.label} on ${values.node}, heap ${values.heap}, projects ${projects.join(' ')}`);
const started = Date.now();
const run = await new Promise((resolve) => {
  // /usr/bin/time -l reports the process's CPU and peak RSS, worker threads and reaped children included.
  const child = spawn('/usr/bin/time', ['-l', process.execPath, ...argv], { cwd: root, env, stdio: ['ignore', 'pipe', 'pipe'] });
  let all = '';
  const take = (d) => {
    all += d;
    appendFileSync(join(dir, 'run.log'), d);
    process.stdout.write(d);
  };
  child.stdout.on('data', take);
  child.stderr.on('data', take);
  child.on('close', (code) => resolve({ all, code }));
});
const wallSeconds = (Date.now() - started) / 1000;

const num = (re) => Number(run.all.match(re)?.[1] ?? NaN);
const heapLog = existsSync(join(dir, 'heap.log')) ? readFileSync(join(dir, 'heap.log'), 'utf8').split('\n') : [];
const afterGc = Object.fromEntries(heapLog.map((l) => l.match(/^gc (?:at (\d+)|(end)[^:]*): (\d+) MB/)).filter(Boolean).map((m) => [m[1] ?? m[2], Number(m[3])]));
const fileLines = heapLog.map((l) => l.match(/^\s*(\d+)\s+([\d.]+)s\s+(\d+) MB\s+peak\s+(\d+) MB\s+(\S+) (\S+)/)).filter(Boolean);
const peaks = fileLines.map((m) => ({ at: Number(m[1]), peakMB: Number(m[4]), project: m[5], file: m[6].replace(root + '/', '') })).sort((a, b) => b.peakMB - a.peakMB);

const graphs = {};
for (const snap of readdirSync(dir).filter((f) => f.endsWith('.heapsnapshot'))) {
  const path = join(dir, snap);
  const read = spawnSync(process.execPath, ['--max-old-space-size=16384', join(root, 'scripts/heap-module-graphs.mjs'), path], { encoding: 'utf8' });
  graphs[snap] = read.status === 0 ? JSON.parse(read.stdout) : { error: read.stderr.slice(-2000) };
  rmSync(path);
}

const row = {
  kind: 'run',
  node: values.node,
  cores: cpus().length,
  ramGB: Math.round(totalmem() / 2 ** 30),
  nodeVersion: process.version,
  defaultHeapLimitMB: Math.round(getHeapStatistics().heap_size_limit / 2 ** 20),
  label: values.label,
  heap: values.heap,
  at: new Date().toISOString(),
  code: run.code,
  oom: /heap out of memory|Reached heap limit/.test(run.all),
  files: fileLines.length,
  testFiles: run.all.match(/Test Files\s+(.*)/)?.[1]?.trim() ?? null,
  wallSeconds,
  userSeconds: num(/([\d.]+) user/),
  sysSeconds: num(/([\d.]+) sys/),
  maxRssMB: Math.round(num(/(\d+)\s+maximum resident set size/) / 2 ** 20),
  afterGcMB: afterGc,
  peaks: peaks.slice(0, 5),
  graphs,
  log: dir,
};
// Also in the run's own directory: a fetch from onto brings --out's runs.jsonl home whole, over the local one.
writeFileSync(join(dir, 'row.json'), JSON.stringify(row) + '\n');
appendFileSync(join(values.out, 'runs.jsonl'), JSON.stringify(row) + '\n');
console.log(`\nbench-run-heap: ${JSON.stringify({ ...row, graphs: Object.keys(graphs) })}`);
