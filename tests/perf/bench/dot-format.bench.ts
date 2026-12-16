/** Reading and writing a 5,000-item Graphviz DOT graph: 2,500 shapes and 2,500 connectors, each with a few fields of its own. */
import type { DataEdge, DataNode } from '@weasel-js/diagram';
import { DIAGRAM_DOT, type DiagramDocument } from '@weasel-js/diagram-formats';
import { group } from './group';

const N = 2500;
const nodes = Array.from({ length: N }, (_, i): DataNode => ({
  id: `n${i}`, lines: [`Shape ${i}`], outline: i % 3 === 0 ? 'diamond' : 'rect', at: { x: (i % 50) * 120, y: Math.floor(i / 50) * 80 }, width: 90, height: 40,
  padding: 8, gap: 4, verticalAlign: 'center', ...(i % 4 === 0 ? { colors: { fill: '#336699' } } : {}),
}));
const edges = Array.from({ length: N }, (_, i): DataEdge => ({
  id: `e${i}`, from: `n${i}`, to: `n${(i * 7 + 1) % N}`, router: 'bezier', ...(i % 2 === 0 ? { label: `to ${i}` } : {}), ...(i % 5 === 0 ? { colors: { dash: [6, 4] } } : {}),
}));
const doc: DiagramDocument = { pages: [{ kind: 'graph', id: 'p', width: 6000, height: 4000, data: { nodes, edges } }], theme: 'paper' };
const { text } = DIAGRAM_DOT.write!(doc);

group('DOT, 5,000 items', (bench) => {
  bench('read', () => { void DIAGRAM_DOT.read!(text); });
  bench('write', () => { DIAGRAM_DOT.write!(doc); });
}, { time: 3000, warmupTime: 1000 });
