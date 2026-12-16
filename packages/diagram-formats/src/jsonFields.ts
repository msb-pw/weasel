/** Every field of a graph page and its items as Diagram JSON holds them, which is all of them, and the check for a field
 *  in a file that is none of these. */
import type { Warnings } from '@weasel-js/registry';
import type { GraphPage } from './document';
import type { GraphCoverage } from './graphWrite';

const NODE_STYLE = { fill: 'kept', stroke: 'kept', text: 'kept', strokeWidth: 'kept', dash: 'kept', header: 'kept', headerText: 'kept' } as const;

/** The Diagram JSON writer's tables, which say that it keeps everything. `jsonFields.test.ts` holds it to that. */
export const JSON_COVERAGE: GraphCoverage = {
  page: {
    id: 'kept', name: 'kept', width: 'kept', height: 'kept', data: 'kept', direction: 'kept', layout: 'kept', notation: 'kept', type: 'kept', embeds: 'kept',
  },
  node: {
    id: 'kept', lines: 'kept', rows: 'kept', outline: 'kept', ports: 'kept', portLabels: 'kept', pinned: 'kept', at: 'kept', width: 'kept', height: 'kept',
    padding: 'kept', gap: 'kept', verticalAlign: 'kept', collapsed: 'kept', marks: 'kept', style: 'kept', colors: 'kept',
  },
  nodeColors: NODE_STYLE,
  rows: {
    header: { text: 'kept', style: 'kept', id: 'kept', pad: 'kept', aside: 'kept' },
    label: { text: 'kept', style: 'kept', id: 'kept' },
    field: { label: 'kept', value: 'kept', style: 'kept', id: 'kept', room: 'kept' },
    ports: { left: 'kept', right: 'kept', height: 'kept' },
    slot: { height: 'kept', width: 'kept', id: 'kept', image: 'kept' },
    divider: { inset: 'kept' },
  },
  edge: {
    id: 'kept', from: 'kept', to: 'kept', fromPort: 'kept', toPort: 'kept', label: 'kept', endLabels: 'kept', labelPlacement: 'kept', router: 'kept',
    waypoints: 'kept', routed: 'kept', routedPorts: 'kept', style: 'kept', colors: 'kept',
  },
  edgeStyle: { stroke: 'kept', width: 'kept', dash: 'kept', markerStart: 'kept', markerEnd: 'kept', label: 'kept', trim: 'kept' },
  container: {
    id: 'kept', role: 'kept', label: 'kept', members: 'kept', lanes: 'kept', reorder: 'kept', axis: 'kept', box: 'kept', laidOut: 'kept', pinned: 'kept',
    style: 'kept', colors: 'kept',
  },
  lane: { id: 'kept', label: 'kept', size: 'kept', laidOut: 'kept', members: 'kept', colors: 'kept' },
  cluster: { id: 'kept', members: 'kept', label: 'kept', rows: 'kept', padding: 'kept', reorder: 'kept' },
  regionColors: NODE_STYLE,
};

const UNKNOWN = 'Diagram JSON fields a diagram does not have were ignored';

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const listOf = (v: unknown): readonly unknown[] => (Array.isArray(v) ? v : []);

/** Names to `warnings` each field of `page` and its items that a diagram does not have. Nothing in `page` is trusted to be
 *  of its type. */
export function checkFields(page: GraphPage, warnings: Warnings): void {
  const { page: pageTable, node, nodeColors, rows, edge, edgeStyle, container, lane, cluster, regionColors } = JSON_COVERAGE;
  const check = (table: object, item: unknown, also?: string) => {
    if (!isRecord(item)) return;
    for (const key of Object.keys(item)) if (!Object.hasOwn(table, key) && key !== also) warnings.list(UNKNOWN, key);
  };
  const checkRows = (list: unknown) => {
    for (const row of listOf(list)) {
      if (!isRecord(row)) continue;
      const kind = String(row.kind);
      if (Object.hasOwn(rows, kind)) check(rows[kind as keyof typeof rows], row, 'kind');
      else warnings.list('Rows of kinds a diagram does not have were ignored', kind);
    }
  };
  check(pageTable, page, 'kind');
  const data = page.data as unknown as Record<string, unknown>;
  for (const n of listOf(data.nodes) as Record<string, unknown>[]) {
    check(node, n);
    check(nodeColors, n.colors);
    checkRows(n.rows);
  }
  for (const e of listOf(data.edges) as Record<string, unknown>[]) {
    check(edge, e);
    check(edgeStyle, e.colors);
  }
  for (const c of listOf(data.containers) as Record<string, unknown>[]) {
    check(container, c);
    check(regionColors, c.colors);
    for (const l of listOf(c.lanes) as Record<string, unknown>[]) {
      check(lane, l);
      check(regionColors, l.colors);
    }
  }
  for (const g of listOf(data.clusters) as Record<string, unknown>[]) {
    check(cluster, g);
    checkRows(g.rows);
  }
}
