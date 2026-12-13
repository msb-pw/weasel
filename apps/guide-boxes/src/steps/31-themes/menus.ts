import type { MenuDef } from '@weasel-js/core';
import * as groups from '@weasel-js/editing/groups';
import { pref, type PrefAlias } from '@weasel-js/prefs';
import { SHORTCUT_SHEET_ID } from '@weasel-js/ui/components/ShortcutSheet';
import { ARRANGE_ROWS } from './arrange';
import { COMMANDS } from './Commands';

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

/** Boxes' menu bar: each group drawn `as: 'menu'` is a title, and `access` is the letter that opens it. The View
 *  menu's last rows are aliases into Boxes' preferences, so a row there edits the value the preferences dialog
 *  edits. An alias of a choice draws one row for each of its options, the chosen one checked. */
export const MENU_BAR = pref.group('Menu bar', {
  file: pref.group('File', {
    save: pref.action(COMMANDS.save), open: pref.action(COMMANDS.open),
  }, { as: 'menu', access: 'f' }),
  edit: pref.group('Edit', {
    history: HISTORY,
    clipboard: CLIPBOARD,
    copies: COPIES,
    add: pref.group('', { selectAll: pref.action('selectAll'), addBox: pref.action('boxes.addBox') }),
  }, { as: 'menu', access: 'e' }),
  arrange: ARRANGE_ROWS,
  view: pref.group('View', {
    // A bare id of an action with variants lists them all: Zoom In, Zoom Out, Reset Zoom, and Fit Content.
    zoom: pref.group('', { zoom: pref.action('viewport.zoom') }),
    snap: pref.group('', { on: alias('snap.on'), toBoxes: alias('snap.toBoxes', 'Snap to other boxes') }),
    show: pref.group('', { rulers: alias('rulers.visible'), accentEvery: alias('grid.accentEvery') }),
    mode: pref.group('', { mode: alias('appearance.mode') }),
    density: pref.group('', { density: alias('appearance.density') }),
  }, { as: 'menu', access: 'v' }),
  help: pref.group('Help', {
    commands: pref.action(COMMANDS.palette), shortcuts: pref.action(SHORTCUT_SHEET_ID),
  }, { as: 'menu', access: 'h' }),
});
