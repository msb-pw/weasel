import '@weasel-js/theme/tokens.css';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, expect, test } from 'vitest';
import type { Rect } from '@weasel-js/geom';
import { pref } from '@weasel-js/prefs';
import { ActionsProvider, useAction, useMenuHost, useMenus } from '@weasel-js/routing/react';
import type { MenuDef, MenuHost } from '@weasel-js/routing';
import { fixedWidth, LIST_END, measureMenuPanel, MENU_CARET_SIZE, UNBOUNDED, type MenuRowFace } from '@weasel-js/ui-logic';
import { ContextMenuHost } from '@weasel-js/ui/components/Menu';
import { createDomMeasureEnv } from '@weasel-js/ui';
import { Button, domButton, type ButtonProps } from '@weasel-js/ui/components/Button';
import { domItemList, type ItemListProps } from '@weasel-js/ui/components/ItemList';
import s from './ItemList/ItemList.module.css';
import cutCss from './ItemList/CutBar.module.css';
import menu from './Menu/Menu.module.css';

// As `measure.browser.test.tsx`, inside `dir="rtl"`: CSS starts every row at the right, and so must `measure`.

afterEach(() => { cleanup(); document.documentElement.removeAttribute('dir'); });
beforeAll(async () => { await document.fonts.ready; });

/** Expects `el`'s left edge and width, relative to `origin`, to be `want`'s, within a pixel. */
function sits(el: Element, origin: Element, want: Rect): void {
  const a = el.getBoundingClientRect(), o = origin.getBoundingClientRect();
  expect(Math.abs(a.x - o.x - want.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(a.width - want.width)).toBeLessThanOrEqual(1);
}

const ICON = <svg viewBox="0 0 16 16"><rect width="16" height="16" /></svg>;

test.each<[string, ButtonProps]>([
  ['a leading icon', { children: 'Save', leadingIcon: ICON }],
  ['icons either side', { children: 'Export', leadingIcon: ICON, trailingIcon: ICON }],
  ['a spinner', { children: 'Saving', loading: true }],
])('a right-to-left button with %s', (_, props) => {
  render(<div dir="rtl"><Button {...props} /></div>);
  const button = screen.getByRole('button');
  const m = domButton.measure(props, UNBOUNDED, createDomMeasureEnv(button));
  const slots = [...button.children];
  expect(slots).toHaveLength(m.layout.parts.length);
  m.layout.parts.forEach(({ rect }, i) => sits(slots[i]!, button, rect));
  expect(slots[0]!.getBoundingClientRect().x).toBeGreaterThan(slots.at(-1)!.getBoundingClientRect().x);
});

function List(props: Omit<ItemListProps, 'onAction'>) {
  return domItemList.draw({ props: { ...props, onAction: () => {} } }, {});
}

test("a right-to-left list's labels and slots", () => {
  const rows = [
    { id: 'a', label: 'Alpha', leading: <span className="swatch" /> },
    { id: 'b', label: 'Bravo', trailing: <button type="button">x</button> },
  ];
  render(
    <div dir="rtl" style={{ width: 240 }}>
      <style>{'.swatch { display: block; width: 12px; height: 12px; flex: none }'}</style>
      <List rows={rows} />
    </div>,
  );
  const list = document.querySelector(`.${s.list}`)!;
  const controls = list.querySelector(`.${s.trailing}:not(:empty)`)!;
  const slotWidth = (_: unknown, slot: 'leading' | 'trailing') => (slot === 'leading' ? 12 : controls.getBoundingClientRect().width);
  const { layout } = domItemList.measure({ props: { rows }, slotWidth }, fixedWidth(240), createDomMeasureEnv(list));
  [...list.querySelectorAll(`.${s.label}`)].forEach((el, i) => sits(el, list, layout.rows[i]!.label));
  sits(list.querySelector('.swatch')!, list, layout.rows[0]!.leading!);
  sits(controls, list, layout.rows[1]!.trailing!);
});

test.each(['x', 'y'] as const)('the cuts and heads of a right-to-left list along %s', (axis) => {
  const rows = ['Alpha', 'Bravo', 'Charlie', 'Delta'].map((label) => ({ id: label.toLowerCase(), label }));
  const props: Omit<ItemListProps, 'onAction'> = {
    rows, axis, cuts: ['charlie', LIST_END], minGroup: 0, onCutsChange: () => {},
    cutLabel: (g) => (g.index === 1 ? 'Later' : undefined), cutBusy: (g) => g.index === 2,
    renderGroup: (g) => `Group ${g.index + 1}`,
  };
  const width = axis === 'y' ? 180 : 2000;
  render(<div dir="rtl" style={{ width }}><List {...props} /></div>);
  const list = document.querySelector(`.${s.list}`)!;
  const { layout } = domItemList.measure({ props }, fixedWidth(width), createDomMeasureEnv(list));
  const all = (name: string) => [...list.querySelectorAll(`.${name}`)];
  all(s.row!).forEach((el, i) => sits(el, list, layout.rows[i]!.rect));
  all(cutCss.head!).forEach((el, i) => sits(el, list, layout.heads[i]!.rect));
  const bars = all(cutCss.cut!);
  expect(bars).toHaveLength(2);
  layout.cuts.forEach((bar, i) => {
    sits(bars[i]!, list, bar.rect);
    [...bars[i]!.querySelectorAll(`.${cutCss.line}`)].forEach((el, j) => sits(el, list, bar.lines[j]!));
    const label = bars[i]!.querySelector(`.${cutCss.label}`);
    if (bar.label && axis === 'y') sits(label!, list, bar.label);
  });
});

test("a right-to-left menu panel's labels and carets", () => {
  const action = (id: string, label: string) => ({ id, label, invoker: { timing: 'immediate' as const, run: () => {} } });
  const MENUS: MenuDef[] = [{
    id: 'm',
    menu: pref.group('', {
      edit: pref.group('', { cut: pref.action('cut') }),
      arr: pref.group('Arrange', { forward: pref.action('forward') }, { as: 'menu' }),
    }),
  }];
  let host: MenuHost | null = null;
  function Setup() {
    useAction(action('cut', 'Cut'));
    useAction(action('forward', 'Forward'));
    useMenus(MENUS);
    host = useMenuHost();
    return <ContextMenuHost />;
  }
  document.documentElement.dir = 'rtl';
  render(<ActionsProvider><Setup /></ActionsProvider>);
  act(() => { host!.open({ menu: 'm', client: { x: 400, y: 20 }, source: 'pointer' }); });
  const panel = screen.getByRole('menu');
  const lines = [...panel.children].filter((el) => /^(separator|menuitem)/.test(el.getAttribute('role') ?? ''));
  const face = {
    rows: lines.map((el): MenuRowFace => (el.getAttribute('role') === 'separator' ? { kind: 'separator' } : {
      kind: 'row', label: el.querySelector(`.${menu.label}`)!.textContent!,
      ...(el.getAttribute('aria-haspopup') === 'menu' ? { trailing: MENU_CARET_SIZE } : {}),
    })),
  };
  const { layout } = measureMenuPanel(face, UNBOUNDED, createDomMeasureEnv(panel));
  layout.rows.forEach((row, i) => {
    if (row.kind === 'separator') return;
    const label = lines[i]!.querySelector(`.${menu.label}`)!.getBoundingClientRect(), o = panel.getBoundingClientRect();
    // The label's grid track is the measured box; its right edge is where its text starts.
    expect(Math.abs(label.right - o.x - (row.label.x + row.label.width))).toBeLessThanOrEqual(1);
    if (row.trailing) sits(lines[i]!.lastElementChild!, panel, row.trailing);
  });
});
