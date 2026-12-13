import * as groups from '@weasel-js/editing/groups';
import { pref } from '@weasel-js/prefs';
import { PREFS_ID } from './Preferences';

/** A run of rows in a menu, set off from its neighbors by separators. */
const rows = (children: Parameters<typeof pref.group>[1]) => pref.group('', children);

/** Boxes' menu bar: each group drawn `as: 'menu'` is a title, and `access` is the letter that opens it. A row names
 *  a registered action by its id, or every action in one of the kit's action groups; it holds no label, key, or
 *  handler of its own. Chapter 28 covers menus, and Chapter 20 the schema this is written in. */
export const MENU_BAR = pref.group('Menu bar', {
  file: pref.group('File', {
    file: rows({ save: pref.action('boxes.save'), open: pref.action('boxes.open') }),
    prefs: rows({ preferences: pref.action(PREFS_ID) }),
  }, { as: 'menu', access: 'f' }),
  edit: pref.group('Edit', {
    history: rows({ all: pref.actions(groups.history) }),
    clipboard: rows({ all: pref.actions(groups.clipboard) }),
    copies: rows({ duplicate: pref.action('duplicate'), delete: pref.action('delete') }),
    boxes: rows({
      addBox: pref.action('boxes.addBox'), recolor: pref.action('boxes.recolor'), paint: pref.action('boxes.paint'),
    }),
    pages: rows({ addPage: pref.action('boxes.addPage') }),
  }, { as: 'menu', access: 'e' }),
  arrange: pref.group('Arrange', {
    structure: rows({ all: pref.actions(groups.structure) }),
    nudge: rows({ all: pref.actions(groups.nudge) }),
    reorder: rows({ all: pref.actions(groups.reorder) }),
    flip: rows({ all: pref.actions(groups.flip), swap: pref.actions(groups.swap) }),
    align: rows({ all: pref.actions(groups.align) }),
    distribute: rows({ all: pref.actions(groups.distribute) }),
    group: rows({ move: pref.action('boxes.moveGroup'), turn: pref.action('boxes.turnGroup') }),
  }, { as: 'menu', access: 'a' }),
  view: pref.group('View', {
    zoom: rows({ zoomIn: pref.action('boxes.zoomIn'), zoomOut: pref.action('boxes.zoomOut') }),
    whole: rows({ fitPage: pref.action('boxes.fitPage'), actualSize: pref.action('boxes.actualSize') }),
    pages: rows({ nextPage: pref.action('boxes.nextPage') }),
  }, { as: 'menu', access: 'v' }),
});
