/**
 * What vite's module graphs hold in a V8 heap snapshot of a vitest process: for every `EnvironmentModuleNode` with a
 * `transformResult`, the strings under each of its fields (`code`, `map`, …), how many graphs hold a copy of the same
 * module, and how much of the total the copies past each module's first make up. Each string is counted once however
 * many objects point at it. Prints one JSON object.
 *
 *   node --max-old-space-size=8192 scripts/heap-module-graphs.mjs <file.heapsnapshot>
 */
import { cli } from './lib/help.mjs';
import { readHeapSnapshot } from './lib/heap-snapshot.mjs';

const { positionals } = cli(import.meta.url, {
  summary: "What vite's module graphs hold in a heap snapshot: the transformed code and maps of every module, by field, by environment, and how much is a second copy of a module another graph also holds.",
  positionals: '<file.heapsnapshot>',
  notes: 'A big snapshot wants node --max-old-space-size=8192.',
});
const [file] = positionals;
if (!file) {
  console.error('heap-module-graphs: name a snapshot');
  process.exit(2);
}

const { snapshot, nodes, edges, strings } = readHeapSnapshot(file);
const meta = snapshot.meta;
const nodeTypes = meta.node_types[0];
const edgeTypes = meta.edge_types[0];
const nf = meta.node_fields.length;
const ef = meta.edge_fields.length;
const [nType, nName, nSize, nEdges] = ['type', 'name', 'self_size', 'edge_count'].map((f) => meta.node_fields.indexOf(f));
const [eType, eName, eTo] = ['type', 'name_or_index', 'to_node'].map((f) => meta.edge_fields.indexOf(f));
const count = nodes.length / nf;

const firstEdge = new Uint32Array(count + 1);
for (let i = 0, e = 0; i < count; i++) {
  firstEdge[i] = e;
  e += nodes[i * nf + nEdges] * ef;
  firstEdge[i + 1] = e;
}
const typeOf = (i) => nodeTypes[nodes[i * nf + nType]];
const isString = (i) => typeOf(i).includes('string');
const PROPERTY = edgeTypes.indexOf('property');
const ELEMENT = edgeTypes.indexOf('element');
const INTERNAL = edgeTypes.indexOf('internal');

/** The node a property edge named `name` leads to from `i`, or -1. */
function prop(i, name) {
  for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += ef) {
    if (edges[e + eType] === PROPERTY && strings[edges[e + eName]] === name) return edges[e + eTo] / nf;
  }
  return -1;
}
const text = (i) => (i >= 0 && isString(i) ? strings[nodes[i * nf + nName]] : null);

const counted = new Uint8Array(count);
/** Bytes of the strings reachable from `i` through properties, elements and a string's own parts, each counted once. */
function stringBytes(i, depth) {
  if (i < 0 || counted[i]) return 0;
  if (isString(i)) {
    counted[i] = 1;
    let bytes = nodes[i * nf + nSize];
    for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += ef) bytes += stringBytes(edges[e + eTo] / nf, depth);
    return bytes;
  }
  if (depth === 0 || typeOf(i) !== 'object' && typeOf(i) !== 'array') return 0;
  let bytes = 0;
  for (let e = firstEdge[i]; e < firstEdge[i + 1]; e += ef) {
    const t = edges[e + eType];
    if (t === PROPERTY || t === ELEMENT || t === INTERNAL) bytes += stringBytes(edges[e + eTo] / nf, depth - 1);
  }
  return bytes;
}

const MB = (n) => Math.round((n / 2 ** 20) * 10) / 10;
const byField = new Map();
const byEnv = new Map();
const copies = new Map();
let modules = 0;
for (let i = 0; i < count; i++) {
  if (typeOf(i) !== 'object' || strings[nodes[i * nf + nName]] !== 'EnvironmentModuleNode') continue;
  const result = prop(i, 'transformResult');
  if (result < 0 || typeOf(result) !== 'object') continue;
  modules++;
  const id = text(prop(i, 'id')) ?? text(prop(i, 'url')) ?? `#${i}`;
  const env = text(prop(i, 'environment')) ?? '?';
  let bytes = 0;
  for (let e = firstEdge[result]; e < firstEdge[result + 1]; e += ef) {
    if (edges[e + eType] !== PROPERTY) continue;
    const field = strings[edges[e + eName]];
    const b = stringBytes(edges[e + eTo] / nf, 4);
    byField.set(field, (byField.get(field) ?? 0) + b);
    bytes += b;
  }
  byEnv.set(env, { modules: (byEnv.get(env)?.modules ?? 0) + 1, bytes: (byEnv.get(env)?.bytes ?? 0) + bytes });
  const c = copies.get(id) ?? { n: 0, bytes: 0, first: bytes };
  c.n++;
  c.bytes += bytes;
  copies.set(id, c);
}

let heapBytes = 0;
for (let i = 0; i < count; i++) heapBytes += nodes[i * nf + nSize];
let total = 0;
let beyondFirst = 0;
const histogram = {};
for (const c of copies.values()) {
  total += c.bytes;
  beyondFirst += c.bytes - c.first;
  histogram[c.n] = (histogram[c.n] ?? 0) + 1;
}
console.log(JSON.stringify({
  snapshot: file,
  heapMB: MB(heapBytes),
  modules,
  distinctModules: copies.size,
  transformMB: MB(total),
  beyondFirstCopyMB: MB(beyondFirst),
  byFieldMB: Object.fromEntries([...byField].sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, MB(v)])),
  byEnv: Object.fromEntries([...byEnv].map(([k, v]) => [k, { modules: v.modules, MB: MB(v.bytes) }])),
  copiesHistogram: histogram,
}));
