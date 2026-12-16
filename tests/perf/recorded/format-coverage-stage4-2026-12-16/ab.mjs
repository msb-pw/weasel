import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const BASE = '322c0b69b2', P = ['registry', 'diagram', 'diagram-formats'];
const sh = (c, only) => execSync(c, { stdio: 'inherit', env: { ...process.env, ...(only ? { BENCH_ONLY: only } : {}) } });
rmSync('.ab', { recursive: true, force: true });
mkdirSync('.ab/base', { recursive: true });
sh(`git archive ${BASE} ${P.map((p) => `packages/${p}/src`).join(' ')} | tar -x -C .ab/base`);
for (const p of P) cpSync(`packages/${p}/src`, `.ab/branch/packages/${p}/src`, { recursive: true });
const use = (which) => { for (const p of P) { rmSync(`packages/${p}/src`, { recursive: true }); cpSync(`.ab/${which}/packages/${p}/src`, `packages/${p}/src`, { recursive: true }); } };
// Runs a side, and a pattern of the cases to run: `ab.mjs 15 'JSON gantt read'`. Every case, 5 times, unless given.
const [runs = '5', only = '^Diagram JSON|gantt|quadrant|git graph|sequence'] = process.argv.slice(2);
mkdirSync('format-ab-out', { recursive: true });
try {
  for (let i = 1; i <= Number(runs); i++) for (const w of i % 2 ? ['base', 'branch'] : ['branch', 'base']) {
    use(w);
    sh(`node tests/perf/bench.mjs --out format-ab-out/${w}-${i}.json tests/perf/bench/data-formats.bench.ts tests/perf/bench/graph-formats.bench.ts`, only);
  }
} finally { use('branch'); rmSync('.ab', { recursive: true, force: true }); }
