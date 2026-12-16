// node compare.mjs <runs.jsonl> <before> <after>: each case's median of its runs' medians, as a Markdown row, and whether
// every run of both sides gave the same answer.
import { readFileSync } from 'node:fs';

const [file, before, after] = process.argv.slice(2);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const cases = new Map();
for (const line of readFileSync(file, 'utf8').trim().split('\n')) {
  const run = JSON.parse(line);
  for (const r of run.records) {
    if (!cases.has(r.case)) cases.set(r.case, {});
    const c = cases.get(r.case);
    (c[run.side] ??= { medians: [], answers: new Set() }).medians.push(median(r.times));
    c[run.side].answers.add(r.answer);
  }
}
for (const [name, c] of cases) {
  const [b, a] = [c[before], c[after]];
  if (!b || !a) continue;
  const [mb, ma] = [median(b.medians), median(a.medians)];
  const same = new Set([...b.answers, ...a.answers]).size === 1;
  console.log(`| ${name} | ${b.medians.length} | ${mb.toFixed(3)} | ${ma.toFixed(3)} | ${ma >= mb ? '+' : ''}${((ma / mb - 1) * 100).toFixed(1)}% | ${same ? 'yes' : `no: ${[...b.answers]} / ${[...a.answers]}`} |`);
}
