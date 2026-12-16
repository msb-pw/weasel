/** Prints each case of one round (`node summary.mjs third`): each side's median of its runs' medians, its range, and the change. A
 *  second argument leaves out that many runs a side from the start. */
import { readFileSync, readdirSync } from 'node:fs';
const [round, skip = '0'] = process.argv.slice(2);
const dir = new URL(`${round}/`, import.meta.url);
const cases = {};
for (const file of readdirSync(dir)) {
  const [side, run] = file.replace('.json', '').split('-');
  if (Number(run) <= Number(skip)) continue;
  for (const { params, metrics } of JSON.parse(readFileSync(new URL(file, dir), 'utf8')).items) {
    const name = params.group.startsWith('DOT') ? `DOT ${params.name}` : params.name;
    ((cases[name] ??= { base: [], branch: [] })[side]).push(metrics.median.value);
  }
}
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };
const shown = (xs) => `${median(xs).toFixed(2)} (${Math.min(...xs).toFixed(2)}–${Math.max(...xs).toFixed(2)})`;
for (const [name, { base, branch }] of Object.entries(cases)) {
  console.log(`| ${name} | ${shown(base)} | ${shown(branch)} | ${((median(branch) / median(base) - 1) * 100).toFixed(1)}% |`);
}
