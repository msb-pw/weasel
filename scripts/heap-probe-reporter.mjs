/**
 * A vitest reporter measuring the main process's heap as a run goes: a line per file to `$HEAP_OUT/heap.log` with
 * heapUsed when the file ended, the most heapUsed sampled since the line before (every 100 ms, so a synchronous burst
 * shows only once it yields), the project and the file. After each count `HEAP_GC_AT` names, and when the run ends,
 * it collects garbage (node needs `--expose-gc`) and logs the heap left; after each count `HEAP_SNAP_AT` names, it
 * writes a snapshot (`snap-<files>.heapsnapshot`), whose own collection gives the same figure. Read two snapshots
 * with `scripts/heap-retainers.mjs <later> --top 30 --base <earlier> --largest 12`, and what vite's module graphs hold
 * with `scripts/heap-module-graphs.mjs`. A snapshot is about the heap's size on disk; delete them once read.
 *
 *   HEAP_OUT=<dir> HEAP_GC_AT=500,2500 node --expose-gc <vitest> run --project=… \
 *     --reporter=default --reporter=./scripts/heap-probe-reporter.mjs
 */
import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { writeHeapSnapshot } from 'node:v8';

const out = process.env.HEAP_OUT ?? 'heap-probe';
const counts = (name) => new Set((process.env[name] ?? '').split(',').filter(Boolean).map(Number));
const snapAt = counts('HEAP_SNAP_AT');
const gcAt = counts('HEAP_GC_AT');
const mb = (n) => (n / 2 ** 20).toFixed(0).padStart(6);
const log = (line) => appendFileSync(join(out, 'heap.log'), line + '\n');

export default class HeapProbeReporter {
  files = 0;
  t0 = Date.now();
  peak = 0;
  sampler = null;

  onInit() {
    mkdirSync(out, { recursive: true });
    this.sampler = setInterval(() => {
      this.peak = Math.max(this.peak, process.memoryUsage().heapUsed);
    }, 100).unref();
  }

  collected(label) {
    if (!globalThis.gc) return;
    globalThis.gc();
    log(`gc ${label}: ${mb(process.memoryUsage().heapUsed).trim()} MB`);
  }

  onTestModuleEnd(mod) {
    this.files++;
    const used = process.memoryUsage().heapUsed;
    const peak = Math.max(this.peak, used);
    this.peak = 0;
    const t = ((Date.now() - this.t0) / 1000).toFixed(1).padStart(7);
    log(`${String(this.files).padStart(6)} ${t}s ${mb(used)} MB  peak ${mb(peak)} MB  ${mod.project.name} ${mod.moduleId}`);
    if (gcAt.has(this.files)) this.collected(`at ${this.files}`);
    if (!snapAt.has(this.files)) return;
    const file = writeHeapSnapshot(join(out, `snap-${this.files}.heapsnapshot`));
    log(`snapshot ${file}, heap after its GC ${mb(process.memoryUsage().heapUsed).trim()} MB`);
  }

  onTestRunEnd() {
    clearInterval(this.sampler);
    this.collected(`end, ${this.files} files`);
  }
}
