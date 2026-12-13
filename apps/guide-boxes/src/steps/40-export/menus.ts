import type { MenuDef } from '@weasel-js/core';
import * as groups from '@weasel-js/editing/groups';
import {
  EDITOR_ACTIONS, EDITOR_MENU_TITLES, editorMenuBar, menu, menuRun, pageMenuFor,
  type MenuContributions, type MenuTitle,
} from '@weasel-js/editor';
import { pref, type PrefAlias } from '@weasel-js/prefs';
import { ARRANGE_ROWS, ARRANGE_RUNS } from './arrange';
import { PALETTE_ID } from './CommandDialogs';

/** Runs of rows that more than one menu shows. A row names a registered action, by its id or by its action group,
 *  and a group with no `as` draws its rows in line, set off by separators. */
const HISTORY = pref.group('', { all: pref.actions(groups.history) });
const CLIPBOARD = pref.group('', { all: pref.actions(groups.clipboard) });
const COPIES = pref.group('', { duplicate: pref.action('duplicate'), delete: pref.action('delete') });

/** What a menu on a selection offers, whatever is selected. `ARRANGE_ROWS` is drawn `as: 'menu'`: here, a submenu. */
const SELECTION = { clipboard: CLIPBOARD, copies: COPIES, arrange: ARRANGE_ROWS };

/** Boxes' context menus. A request is answered by the first whose `when` matches what it landed on, so the menu for
 *  a box comes before the one for any selection. */
export const CONTEXT_MENUS: MenuDef[] = [
  // On a box, or a selection of nothing but boxes: Paint, which fills only boxes, ahead of the rest.
  {
    id: 'boxes.box',
    when: { bodyTarget: 'selected-body', bodyKind: 'box' },
    menu: pref.group('', { paint: pref.action('boxes.paint'), ...SELECTION }),
  },
  // On anything else that can be selected: a link, a picture, the lane, a group, or a mix of them.
  { id: 'boxes.selection', when: { bodyTarget: 'selected-body' }, menu: pref.group('', SELECTION) },
  // On the empty page or the workspace around it.
  {
    id: 'boxes.canvas',
    when: { bodyTarget: 'empty' },
    menu: pref.group('', {
      add: pref.group('', {
        paste: pref.action('clipboard.paste'), selectAll: pref.action('selectAll'), addBox: pref.action('boxes.addBox'),
      }),
      history: HISTORY,
    }),
  },
];

/** A second place for a leaf of another schema: the row draws that leaf's control, and reads and writes its value at
 *  the leaf's own path. A `name` left empty is the leaf's. */
const alias = (of: string, name = ''): PrefAlias => ({ kind: 'alias', name, description: '', default: undefined, of });

/** The bar's titles: the frame's, in the frame's order, then Help, which the frame has no title for. A title nothing
 *  is filed under is left off, as Format is here. */
const TITLES: readonly MenuTitle[] = [...EDITOR_MENU_TITLES, { key: 'help', title: 'Help', access: 'h' }];

/** What each title holds, filed under the title's key as runs. `menuRun` is a run of action rows by id. The View
 *  menu's last runs are aliases into Boxes' preferences, so a row there edits the value the preferences dialog edits.
 *  An alias of a choice draws one row for each of its options, the chosen one checked. */
const MENUS: MenuContributions = {
  file: {
    document: menuRun({ new: 'boxes.new', open: 'boxes.open', openLarge: 'boxes.openLarge', save: 'boxes.save' }),
    // A run holding one row, Export, which opens a submenu of the three export commands.
    export: pref.group('', {
      export: menu('Export', {
        formats: menuRun({ svg: 'boxes.export.svg', png: 'boxes.export.png', pdf: 'boxes.export.pdf' }),
      }),
    }),
    // The frame's own command, which opens the frame's dialog.
    app: menuRun({ preferences: EDITOR_ACTIONS.preferences }),
  },
  edit: {
    history: HISTORY,
    clipboard: CLIPBOARD,
    copies: COPIES,
    add: menuRun({ selectAll: 'selectAll', addBox: 'boxes.addBox' }),
    boxes: menuRun({ recolor: 'boxes.recolor', paint: 'boxes.paint' }),
  },
  view: {
    zoom: menuRun({ zoomIn: 'boxes.zoomIn', zoomOut: 'boxes.zoomOut' }),
    whole: menuRun({ fitPage: 'boxes.fitPage', actualSize: 'boxes.actualSize' }),
    snap: pref.group('', { on: alias('snap.on'), toBoxes: alias('snap.toBoxes', 'Snap to other boxes') }),
    show: pref.group('', { rulers: alias('rulers.visible'), accentEvery: alias('grid.accentEvery') }),
    large: pref.group('', {
      cull: alias('large.cull'), collapse: alias('large.collapse'), readout: alias('large.readout'),
    }),
    mode: pref.group('', { mode: alias('appearance.mode') }),
    density: pref.group('', { density: alias('appearance.density') }),
  },
  // The context menus' Arrange runs, then Boxes' two commands on the group it opens with.
  arrange: { ...ARRANGE_RUNS, group: menuRun({ move: 'boxes.moveGroup', turn: 'boxes.turnGroup' }) },
  // The frame's Page menu: Add Page and Delete Page, then Previous Page and Next Page.
  page: pageMenuFor(),
  help: { all: menuRun({ commands: PALETTE_ID, shortcuts: EDITOR_ACTIONS.shortcuts }) },
};

/** Boxes' menu bar, as the frame builds one: a menu for each title that has runs, in the titles' order. */
export const MENU_BAR = editorMenuBar(MENUS, TITLES);
