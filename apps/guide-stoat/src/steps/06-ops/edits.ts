import { defaultCommitAdapter, type NodeId, type Scene } from '@weasel-js/core';
// --8<-- [start:ops-import]
import * as ops from '@weasel-js/core/ops';
// --8<-- [end:ops-import]
import type { StoatData } from './drawBox';
import type { StoatLayer } from './Stoat';

type StoatScene = Scene<StoatData, StoatLayer>;

/** Where added boxes go: a row under the others, one slot per box. */
const ROW = { x: 40, y: 180, step: 140 };
/** How many boxes the row holds. */
export const ROW_SLOTS = 4;
/** Each slot's fill and stroke, in order. */
const SLOT_PAINT = [
  { fill: '#dadaeb', stroke: '#756bb1' },
  { fill: '#fdd0a2', stroke: '#e6550d' },
  { fill: '#c7e9c0', stroke: '#31a354' },
  { fill: '#c6dbef', stroke: '#3182bd' },
];

/** The boxes "Add box" made, oldest first: every box among the roots but Start, the first. */
export function addedBoxesOf(scene: StoatScene): NodeId[] {
  return scene.roots.filter((id) => scene.get(id)?.data.role === 'box').slice(1);
}

// --8<-- [start:add-box]
/** Adds a box and its label in the next free slot, as one undo entry built from mutator calls. */
export function addBox(scene: StoatScene): void {
  const slot = addedBoxesOf(scene).length;
  const paint = SLOT_PAINT[slot % SLOT_PAINT.length];
  scene.batch('Add box', () => {
    const id = scene.add({
      kind: 'mark', layer: 'boxes',
      pose: { x: ROW.x + slot * ROW.step, y: ROW.y, width: 120, height: 80 },
      data: { role: 'box', fill: { paint: { color: paint.fill } }, stroke: { paint: { color: paint.stroke }, width: 2 } },
    });
    scene.add({
      parent: id, kind: 'mark', layer: 'boxes', pickable: false,
      pose: { x: 0, y: 0, width: 120, height: 80 }, data: { role: 'label', text: `Box ${slot + 1}` },
    });
  });
}
// --8<-- [end:add-box]

/** Deletes the newest added box, its label with it, as one op in one undo entry. */
export function deleteBox(scene: StoatScene): void {
  const id = addedBoxesOf(scene).at(-1);
  const node = id === undefined ? undefined : scene.get(id);
  if (node === undefined) return;
  scene.applyBatch([ops.delete({ node })], 'Delete box', defaultCommitAdapter(scene));
}

// --8<-- [start:recolor]
/** Hands each box's fill to the next box in paint order, the last's to the first: one op per box, one entry. */
export function recolor(scene: StoatScene): void {
  const boxes = scene.renderOrderNodes().flatMap((n) => (n.data.role === 'box' ? [{ id: n.id, data: n.data }] : []));
  const changes = boxes.map((box, i) => {
    const before = boxes[(i + boxes.length - 1) % boxes.length];
    return ops.setData({ id: box.id, from: box.data, to: { ...box.data, fill: before.data.fill } });
  });
  scene.applyBatch(changes, 'Recolor', defaultCommitAdapter(scene));
}
// --8<-- [end:recolor]
