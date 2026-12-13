import '@weasel-js/routing';
import { ActionDisabledReason, defaultCommitAdapter, defineAction, type DepName, type NodeId, type Scene } from '@weasel-js/core';
import * as ops from '@weasel-js/core/ops';
import { icon } from '../../icons.gen';
import type { BoxesData } from './drawBox';

declare module '@weasel-js/routing' {
  interface DepSchema {
    /** The color Boxes paints with, as `#rrggbb`: app state, published by `useDepSource`. */
    'boxes.color'?: string;
  }
}

// An augmentation that stops merging still compiles; this line fails when the key is missing.
const _merged: DepName = 'boxes.color';
void _merged;

/** The `scene` dep erases the scene's types; an action that knows its app's data casts it back. */
type PaintedScene = Scene<BoxesData, string, unknown>;

/** The boxes among `ids`: what Paint fills. */
function boxesIn(scene: PaintedScene, ids: readonly NodeId[]): NodeId[] {
  return ids.filter((id) => scene.get(id)?.data?.role === 'box');
}

/** Fills the boxes among the operands with the app's current color, as one undo entry. It holds no state of its
 *  own: the scene, the operands, and the color are all deps, read fresh on each run. */
export const paintAction = defineAction({
  id: 'boxes.paint',
  label: 'Paint',
  icon: icon('ui:droplet'),
  requires: ['scene', 'operands', 'boxes.color'],
  enabled: (deps) => {
    const scene = deps?.scene as PaintedScene | undefined;
    const ids = deps?.operands?.get() ?? [];
    if (!scene || ids.length === 0) return ActionDisabledReason.SelectionRequired;
    return boxesIn(scene, ids).length > 0 || ActionDisabledReason.NotApplicable;
  },
  invoker: {
    timing: 'immediate',
    run: (deps) => {
      const scene = deps.scene as PaintedScene | undefined;
      const color = deps['boxes.color'];
      if (!scene || !deps.operands || !color) return;
      const changes = boxesIn(scene, deps.operands.get()).flatMap((id) => {
        const data = scene.get(id)!.data;
        return data?.role === 'box' ? [ops.setData({ id, from: data, to: { ...data, fill: { paint: { color } } } })] : [];
      });
      scene.applyBatch(changes, 'Paint', defaultCommitAdapter(scene));
    },
  },
});
