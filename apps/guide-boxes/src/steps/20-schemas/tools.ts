import { VIEW_TOOLS, defineTool, toolSet } from '@weasel-js/core';
import { INSERT_DRAG_MODS, SELECT_TOOLS } from '@weasel-js/editing';

/** Boxes' box tool: a drag runs the kit's `insert` action for the kind `box`, which Boxes' `insert` dep builds. */
export const BOX_TOOL = defineTool({
  id: 'box',
  keybinding: { key: 'R' },
  capabilities: ['creates-shapes'],
  cursor: 'crosshair',
  presentation: { label: 'Box', group: 'shape' },
  bindings: [
    { spec: { kind: 'drag', mods: INSERT_DRAG_MODS }, actionId: 'insert', opts: { id: 'box.drag', params: { kind: 'box' } } },
  ],
});

/** The palette's tools, in order: the kit's select and lasso, Boxes' box, and core's hand. */
export const BOXES_TOOLS = toolSet<string>('boxes', [SELECT_TOOLS, 'box', VIEW_TOOLS]);
