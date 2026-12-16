import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync } from 'node:fs';
const BASE = '2cf0dcd935', P = ['registry', 'diagram', 'diagram-formats'];
const sh = (c) => execSync(c, { stdio: 'inherit' });
rmSync('.ab', { recursive: true, force: true });
mkdirSync('.ab/base', { recursive: true });
sh(`git archive ${BASE} ${P.map((p) => `packages/${p}/src`).join(' ')} | tar -x -C .ab/base`);
for (const p of P) cpSync(`packages/${p}/src`, `.ab/branch/packages/${p}/src`, { recursive: true });
const use = (which) => { for (const p of P) { rmSync(`packages/${p}/src`, { recursive: true }); cpSync(`.ab/${which}/packages/${p}/src`, `packages/${p}/src`, { recursive: true }); } };
mkdirSync('format-ab-out', { recursive: true });
try {
  for (let i = 1; i <= 8; i++) for (const w of i % 2 ? ['base', 'branch'] : ['branch', 'base']) {
    use(w);
    sh(`node tests/perf/bench.mjs --out format-ab-out/${w}-${i}.json tests/perf/bench/dot-format.bench.ts tests/perf/bench/graph-formats.bench.ts`);
  }
} finally { use('branch'); rmSync('.ab', { recursive: true, force: true }); }
