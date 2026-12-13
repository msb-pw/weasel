import { createKeymapContribution, key } from '@weasel-js/core';
import * as groups from '@weasel-js/editing/groups';
import { pref } from '@weasel-js/prefs';

/** Boxes' Arrange keymap. A opens it, and while it is open L, R, T, and B line the selection up on its left, right,
 *  top, or bottom edge. Its keys are live only while it is open, so B aligns bottoms here and adds a box outside it. */
export const ARRANGE = createKeymapContribution({
  id: 'arrange',
  label: 'Arrange',
  leader: key('A'),
  bindings: [
    { spec: key('L'), actionId: 'align.left', opts: { id: 'arrange.left' } },
    { spec: key('R'), actionId: 'align.right', opts: { id: 'arrange.right' } },
    { spec: key('T'), actionId: 'align.top', opts: { id: 'arrange.top' } },
    { spec: key('B'), actionId: 'align.bottom', opts: { id: 'arrange.bottom' } },
  ],
});

/** The Arrange menu, as a schema a bar draws: one group drawn as a menu, with a row for every action registered in
 *  each of the kit's arranging groups. It names no action itself, so a canvas without `presets.swap` has no Swap
 *  row. */
export const ARRANGE_MENU = pref.group('Arrange', {
  arrange: pref.group('Arrange', {
    structure: pref.actions(groups.structure),
    afterStructure: pref.separator(),
    reorder: pref.actions(groups.reorder),
    afterReorder: pref.separator(),
    align: pref.actions(groups.align),
    distribute: pref.actions(groups.distribute),
    afterDistribute: pref.separator(),
    flip: pref.actions(groups.flip),
    swap: pref.actions(groups.swap),
  }, { as: 'menu' }),
});
