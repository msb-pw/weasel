/** Every field of a chart and a sequence as Diagram JSON holds them, which is all of them, and the check for a field in a file that is none of these. */
import type { PlotKind } from '@weasel-js/plot';
import { getOwn } from '@weasel-js/registry';
import type { PlotCoverage, SequenceCoverage } from './plotCoverage';

const PAGE = { id: 'kept', name: 'kept', width: 'kept', height: 'kept', data: 'kept' } as const;
const COLORS = { fill: 'kept', stroke: 'kept', text: 'kept', strokeWidth: 'kept', dash: 'kept', header: 'kept', headerText: 'kept' } as const;
const MARK = { participant: 'kept' } as const;

/** The Diagram JSON writer's tables for a chart. `jsonPlotFields.test.ts` holds it to them. */
export const JSON_PLOTS: PlotCoverage = {
  page: PAGE,
  data: {
    xychart: { title: 'kept', orientation: 'kept', x: 'kept', y: 'kept', series: 'kept' },
    gantt: { title: 'kept', dateFormat: 'kept', axisFormat: 'kept', excludes: 'kept', todayMarker: 'kept', sections: 'kept' },
    timeline: { title: 'kept', sections: 'kept' },
    pie: { title: 'kept', showData: 'kept', slices: 'kept' },
    quadrant: { title: 'kept', x: 'kept', y: 'kept', quadrants: 'kept', points: 'kept', classes: 'kept', classOrder: 'kept' },
    journey: { title: 'kept', sections: 'kept' },
    gitgraph: { title: 'kept', orientation: 'kept', mainBranch: 'kept', commands: 'kept' },
    sankey: { title: 'kept', links: 'kept' },
    packet: { title: 'kept', bitsPerRow: 'kept', fields: 'kept' },
    radar: { title: 'kept', axes: 'kept', curves: 'kept', min: 'kept', max: 'kept', graticule: 'kept', ticks: 'kept', showLegend: 'kept' },
  },
  xAxis: { band: { title: 'kept', categories: 'kept' }, range: { title: 'kept', min: 'kept', max: 'kept' } },
  ganttStart: { date: { date: 'kept' }, after: { ids: 'kept' }, previous: {} },
  ganttEnd: { date: { date: 'kept' }, duration: { amount: 'kept', unit: 'kept' }, until: { ids: 'kept' } },
  gitCommand: {
    commit: { id: 'kept', type: 'kept', tag: 'kept', message: 'kept' },
    branch: { name: 'kept', order: 'kept' },
    checkout: { name: 'kept' },
    merge: { branch: 'kept', id: 'kept', type: 'kept', tag: 'kept' },
    'cherry-pick': { id: 'kept', tag: 'kept', parent: 'kept' },
  },
  records: {
    xyValueAxis: { title: 'kept', min: 'kept', max: 'kept' },
    xySeries: { kind: 'kept', name: 'kept', values: 'kept' },
    ganttSection: { name: 'kept', tasks: 'kept' },
    ganttTask: { name: 'kept', id: 'kept', tags: 'kept', start: 'kept', end: 'kept' },
    timelineSection: { name: 'kept', periods: 'kept' },
    timelinePeriod: { label: 'kept', events: 'kept' },
    pieSlice: { label: 'kept', value: 'kept' },
    quadrantAxis: { low: 'kept', high: 'kept' },
    quadrantPoint: { name: 'kept', x: 'kept', y: 'kept', className: 'kept', style: 'kept' },
    quadrantStyle: { radius: 'kept', color: 'kept', strokeColor: 'kept', strokeWidth: 'kept' },
    journeySection: { name: 'kept', tasks: 'kept' },
    journeyTask: { name: 'kept', score: 'kept', actors: 'kept' },
    sankeyLink: { source: 'kept', target: 'kept', value: 'kept' },
    packetField: { start: 'kept', end: 'kept', label: 'kept', relative: 'kept' },
    radarAxis: { id: 'kept', label: 'kept' },
    radarCurve: { id: 'kept', label: 'kept', values: 'kept' },
  },
};

/** The Diagram JSON writer's tables for a sequence. */
export const JSON_SEQUENCE: SequenceCoverage = {
  page: PAGE,
  data: { participants: 'kept', steps: 'kept', boxes: 'kept', autonumber: 'kept' },
  participant: { id: 'kept', label: 'kept', outline: 'kept', style: 'kept', colors: 'kept' },
  steps: {
    message: {
      id: 'kept', from: 'kept', to: 'kept', text: 'kept', line: 'kept', head: 'kept', both: 'kept', async: 'kept', activate: 'kept', deactivate: 'kept',
    },
    note: { id: 'kept', over: 'kept', side: 'kept', text: 'kept' },
    activate: MARK, deactivate: MARK, create: MARK, destroy: MARK,
    fragment: { id: 'kept', type: 'kept', sections: 'kept', colors: 'kept' },
  },
  section: { label: 'kept', steps: 'kept' },
  box: { id: 'kept', label: 'kept', members: 'kept', colors: 'kept' },
  boxColors: COLORS,
  regionColors: COLORS,
};

/** Reports each field of `item` that `table` does not name, `kind` excepted. Anything but an object has none. */
export type FieldCheck = (table: object, item: unknown) => void;

type Item = Readonly<Record<string, unknown>>;
const listOf = (v: unknown): readonly Item[] => (Array.isArray(v) ? v : []);
const R = JSON_PLOTS.records;

/** What to check of each kind of chart beside its own fields. */
const PARTS: { readonly [K in PlotKind]: (data: Item, check: FieldCheck) => void } = {
  xychart: (d, check) => {
    const x = d.x as Item | undefined;
    check(x?.kind === 'range' ? JSON_PLOTS.xAxis.range : JSON_PLOTS.xAxis.band, x);
    check(R.xyValueAxis, d.y);
    for (const s of listOf(d.series)) check(R.xySeries, s);
  },
  gantt: (d, check) => {
    for (const section of listOf(d.sections)) {
      check(R.ganttSection, section);
      for (const task of listOf(section.tasks)) {
        check(R.ganttTask, task);
        check(JSON_PLOTS.ganttStart[(task.start as { kind: 'date' }).kind], task.start);
        check(JSON_PLOTS.ganttEnd[(task.end as { kind: 'date' }).kind], task.end);
      }
    }
  },
  timeline: (d, check) => {
    for (const section of listOf(d.sections)) {
      check(R.timelineSection, section);
      for (const period of listOf(section.periods)) check(R.timelinePeriod, period);
    }
  },
  pie: (d, check) => { for (const s of listOf(d.slices)) check(R.pieSlice, s); },
  quadrant: (d, check) => {
    check(R.quadrantAxis, d.x);
    check(R.quadrantAxis, d.y);
    for (const p of listOf(d.points)) {
      check(R.quadrantPoint, p);
      check(R.quadrantStyle, p.style);
    }
    for (const style of Object.values(d.classes ?? {})) check(R.quadrantStyle, style);
  },
  journey: (d, check) => {
    for (const section of listOf(d.sections)) {
      check(R.journeySection, section);
      for (const task of listOf(section.tasks)) check(R.journeyTask, task);
    }
  },
  gitgraph: (d, check) => { for (const c of listOf(d.commands)) check(JSON_PLOTS.gitCommand[c.kind as 'commit'], c); },
  sankey: (d, check) => { for (const l of listOf(d.links)) check(R.sankeyLink, l); },
  packet: (d, check) => { for (const f of listOf(d.fields)) check(R.packetField, f); },
  radar: (d, check) => {
    for (const a of listOf(d.axes)) check(R.radarAxis, a);
    for (const c of listOf(d.curves)) check(R.radarCurve, c);
  },
};

/** Checks every field of a chart's `data`, which `plotDataProblem` has found drawable. */
export function checkPlotFields(data: object, check: FieldCheck): void {
  const kind = (data as { kind: PlotKind }).kind;
  check(JSON_PLOTS.data[kind], data);
  getOwn(PARTS, kind)!(data as Item, check);
}

/** Checks every field of a sequence's `data`, which `sequenceDataProblem` has found drawable. */
export function checkSequenceFields(data: object, check: FieldCheck): void {
  const d = data as Item;
  check(JSON_SEQUENCE.data, d);
  for (const p of listOf(d.participants)) {
    check(JSON_SEQUENCE.participant, p);
    check(COLORS, p.colors);
  }
  const steps = (list: unknown): void => {
    for (const s of listOf(list)) {
      check(JSON_SEQUENCE.steps[s.kind as 'message'], s);
      if (s.kind !== 'fragment') continue;
      check(COLORS, s.colors);
      for (const section of listOf(s.sections)) {
        check(JSON_SEQUENCE.section, section);
        steps(section.steps);
      }
    }
  };
  steps(d.steps);
  for (const b of listOf(d.boxes)) {
    check(JSON_SEQUENCE.box, b);
    check(COLORS, b.colors);
  }
}
