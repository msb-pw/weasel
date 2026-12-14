import { createKeymapContribution, key } from '@weasel-js/core';
import * as groups from '@weasel-js/editing/groups';
import { menu, type MenuRuns } from '@weasel-js/editor';
import { pref } from '@weasel-js/prefs';

/** Stoat's Arrange keymap. A opens it, and while it is open L, R, T, and B line the selection up on its left, right,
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

/** What the Arrange menu holds, as the frame's menu bar takes it: runs, each a group of rows set off from the next by
 *  a separator. A run here lists every action registered in one or two of the kit's arranging groups, and names no
 *  action itself, so a canvas without `presets.swap` has no Swap row. */
export const ARRANGE_RUNS: MenuRuns = {
  structure: pref.group('', { all: pref.actions(groups.structure) }),
  nudge: pref.group('', { all: pref.actions(groups.nudge) }),
  reorder: pref.group('', { all: pref.actions(groups.reorder) }),
  flip: pref.group('', { all: pref.actions(groups.flip), swap: pref.actions(groups.swap) }),
  align: pref.group('', { all: pref.actions(groups.align) }),
  distribute: pref.group('', { all: pref.actions(groups.distribute) }),
};

/** The same runs under a title, for a context menu to draw as a submenu. `menu` is the frame's builder for one title,
 *  which its menu bar calls for each of its own. */
export const ARRANGE_ROWS = menu('Arrange', ARRANGE_RUNS, 'a');
