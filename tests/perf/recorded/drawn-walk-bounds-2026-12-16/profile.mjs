// node profile.mjs <dir of .cpuprofile>: of the time under the bench's `timed`, each function's own and whole ms a call.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const CALLS = 610;
const self = new Map(), whole = new Map();
let sum = 0;
for (const f of readdirSync(process.argv[2])) {
  const p = JSON.parse(readFileSync(join(process.argv[2], f), 'utf8'));
  const nodes = new Map(p.nodes.map((n) => [n.id, n]));
  for (const n of p.nodes) for (const c of n.children ?? []) nodes.get(c).parent = n.id;
  const label = (n) => `${n.callFrame.functionName || '(anonymous)'} ${n.callFrame.url.split('/').slice(-1)[0].split('?')[0]}:${n.callFrame.lineNumber + 1}`;
  const stackOf = new Map();
  const stack = (id) => {
    let s = stackOf.get(id);
    if (s === undefined) {
      const n = nodes.get(id);
      s = n.parent === undefined ? [label(n)] : [...stack(n.parent), label(n)];
      stackOf.set(id, s);
    }
    return s;
  };
  p.samples.forEach((id, i) => {
    const s = stack(id);
    const at = s.findIndex((l) => l.startsWith('timed '));
    if (at < 0) return;
    const ms = p.timeDeltas[i] / 1000;
    sum += ms;
    const under = s.slice(at + 1);
    const last = under.at(-1) ?? 'timed';
    self.set(last, (self.get(last) ?? 0) + ms);
    for (const l of new Set(under)) whole.set(l, (whole.get(l) ?? 0) + ms);
  });
}
console.log(`${(sum / CALLS).toFixed(3)} ms a call`);
for (const [name, m] of [['own', self], ['whole', whole]]) {
  console.log(`-- ${name}`);
  for (const [l, ms] of [...m].sort((a, b) => b[1] - a[1]).slice(0, 26)) console.log(`${(ms / CALLS).toFixed(3).padStart(8)}  ${l}`);
}
