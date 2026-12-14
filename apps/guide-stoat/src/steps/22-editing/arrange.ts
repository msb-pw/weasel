import { createKeymapContribution, key } from '@weasel-js/core';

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
