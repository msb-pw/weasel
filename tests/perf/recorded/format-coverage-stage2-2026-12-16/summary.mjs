/** Prints each case's median of medians a side, and of its quietest half, from the runs beside this file. */
import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('.', import.meta.url).pathname;
const runs = { base: {}, branch: {} };
const medianOf = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
for (const f of readdirSync(dir).filter((n) => /^(base|branch)-\d+\.json$/.test(n))) {
  for (const item of JSON.parse(readFileSync(dir + f, 'utf8')).items) (runs[f.split('-')[0]][item.id.split(' > ').slice(1).join(': ')] ??= []).push(item.metrics);
}
const pick = (m) => m.median ?? m.p50 ?? m['median ms'] ?? Object.entries(m).find(([k]) => /median|p50/i.test(k))?.[1];
const num = (v) => (typeof v === 'object' ? v.value : v);
for (const [name, base] of Object.entries(runs.base)) {
  const [a, b] = [base, runs.branch[name]].map((l) => l.map((m) => num(pick(m))).sort((x, y) => x - y));
  const half = (l) => medianOf(l.slice(0, l.length / 2));
  console.log(`${name}\t${medianOf(a).toFixed(2)}\t${medianOf(b).toFixed(2)}\t${((medianOf(b) / medianOf(a) - 1) * 100).toFixed(1)}%\t${half(a).toFixed(2)}\t${half(b).toFixed(2)}\t${((half(b) / half(a) - 1) * 100).toFixed(1)}%`);
}
