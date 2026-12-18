/** Every measure that answers part rects, where the target reads right to left: the parts sit where CSS would put them. */
import { describe, expect, it } from 'vitest';
import type { Rect } from '@weasel-js/geom';
import {
  UNBOUNDED, exactly, fixedWidth, gapAt, measureButton, measureMenuPanel, measureRowList, rowListAlong, rowSpansOf,
  type MeasureEnv, type RowListFace,
} from './index';

const TOKENS: Record<string, string> = {
  '--wzl-control-h': '28px', '--wzl-control-h-sm': '22px', '--wzl-font-size': '13px', '--wzl-font-size-sm': '12px',
  '--wzl-font-size-xs': '10px', '--wzl-space-1': '2px', '--wzl-space-2': '4px', '--wzl-space-3': '6px',
  '--wzl-space-4': '8px', '--wzl-space-6': '12px', '--wzl-space-8': '16px',
};

const env = (direction?: 'ltr' | 'rtl'): MeasureEnv => ({
  token: (name) => TOKENS[name],
  text: (text, font) => ({ width: text.length * font.size * 0.5, ascent: font.size * 0.8, descent: font.size * 0.2 }),
  ...(direction ? { direction: () => direction } : {}),
});

const mirrored = (r: Rect, width: number): Rect => ({ ...r, x: width - r.x - r.width });

/** Every rect in `value`, by its path. */
function rectsIn(value: unknown, path = ''): [string, Rect][] {
  if (typeof value !== 'object' || value === null) return [];
  if ('x' in value && 'width' in value) return [[path, value as Rect]];
  return Object.entries(value).filter(([k]) => k !== 'metrics').flatMap(([k, v]) => rectsIn(v, `${path}/${k}`));
}

const button = { label: 'Save', leadingIcon: 'a', trailingIcon: 'b' };
const menu = {
  rows: [
    { kind: 'row', label: 'Cut', trailing: '⌘X' }, { kind: 'separator' }, { kind: 'row', label: 'More', trailing: 10, current: true },
  ],
} as const;
const list: RowListFace = {
  rows: [
    { id: 'a', label: 'Alpha', leadingWidth: 12, trailingWidth: 20 }, { id: 'b', label: 'Beta' }, { id: 'c', label: 'Gamma' },
  ],
  cuts: { names: ['b', 'c'], editable: true, label: (g) => (g.index === 1 ? 'cut here' : undefined), busy: (g) => g.index === 2 },
  head: () => 'A group',
};

const CASES: [string, (e: MeasureEnv) => { width: number; height: number; baseline: number; layout: object }][] = [
  ['a button', (e) => measureButton(button, UNBOUNDED, e)],
  ['a button wider than its parts', (e) => measureButton(button, exactly(200, 40), e)],
  ['a button too narrow for its label', (e) => measureButton(button, fixedWidth(50), e)],
  ['a busy button', (e) => measureButton({ label: 'Save', loading: true }, UNBOUNDED, e)],
  ['a menu panel', (e) => measureMenuPanel(menu, UNBOUNDED, e)],
  ['a menu panel given a width', (e) => measureMenuPanel(menu, fixedWidth(300), e)],
  ['a column of rows with cuts and heads', (e) => measureRowList(list, fixedWidth(240), e)],
  ['a line of rows with cuts and heads', (e) => measureRowList({ ...list, axis: 'x' }, UNBOUNDED, e)],
  ['an empty list', (e) => measureRowList({ rows: [], empty: 'Nothing here' }, fixedWidth(240), e)],
];

describe('a measure under a right-to-left direction', () => {
  it.each(CASES)('%s keeps its box and mirrors every part in it', (_, measure) => {
    const ltr = measure(env('ltr'));
    const rtl = measure(env('rtl'));
    expect([rtl.width, rtl.height, rtl.baseline]).toEqual([ltr.width, ltr.height, ltr.baseline]);
    const expected = rectsIn(ltr.layout).map(([path, r]) => [path, mirrored(r, ltr.width)] as const);
    const got = rectsIn(rtl.layout);
    expect(got.map(([path]) => path)).toEqual(expected.map(([path]) => path));
    got.forEach(([path, r], i) => {
      for (const k of ['x', 'y', 'width', 'height'] as const) expect(r[k], `${path}.${k}`).toBeCloseTo(expected[i]![1][k], 9);
    });
  });

  it.each(CASES)('%s reads left to right where the target says nothing', (_, measure) => {
    expect(rectsIn(measure(env()).layout)).toEqual(rectsIn(measure(env('ltr')).layout));
  });

  it("puts a button's first part at the right, a row's controls and a menu row's shortcut at the left", () => {
    const b = measureButton(button, UNBOUNDED, env('rtl'));
    expect(b.layout.parts.map((p) => p.part)).toEqual(['leading', 'label', 'trailing']);
    expect(b.layout.parts.map((p) => p.rect.x)).toEqual([...b.layout.parts.map((p) => p.rect.x)].sort((x, y) => y - x));
    const row = measureRowList({ rows: list.rows }, fixedWidth(240), env('rtl')).layout.rows[0]!;
    expect(row.trailing!.x).toBe(8);
    expect(row.leading!.x).toBe(240 - 8 - 12);
    const item = measureMenuPanel(menu, fixedWidth(300), env('rtl')).layout.rows[0]!;
    expect(item.kind === 'row' && [item.trailing!.x, item.icon.x + item.icon.width]).toEqual([9, 291]);
  });

  it('finds the gap a point names in a line of rows, whichever end it starts from', () => {
    for (const direction of ['ltr', 'rtl'] as const) {
      for (const rows of [list.rows, list.rows.slice(0, 1)]) {
        const { layout, width } = measureRowList({ rows, axis: 'x' }, UNBOUNDED, env(direction));
        const at = (x: number) => gapAt(rowSpansOf(layout), rowListAlong(layout, { x: direction === 'ltr' ? x : width - x, y: 0 }));
        expect([at(1), at(width - 1)]).toEqual([0, rows.length]);
      }
    }
  });
});
