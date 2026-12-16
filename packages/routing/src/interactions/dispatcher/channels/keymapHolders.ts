/** The dispatch cores of canvases with a keyboard channel, each able to say whether a keymap open on it keeps a
 *  keystroke. */
import { createHolds } from '@weasel-js/registry';
import { isEditableTarget } from '../../keyHelpers';
import type { DispatchCore } from '../dispatchCore';
import { keptByKeymap } from '../keymapRoute';
import { bindsInKeymap } from '../predict';
import { keystrokeEvents } from './keystroke';

const HOLDERS = createHolds<DispatchCore>();
const NONE_ENGAGED: ReadonlySet<string> = new Set();

/** List `core` until the returned release runs. */
export function listKeymapHolder(core: DispatchCore): () => void {
  return HOLDERS.hold(core);
}

/** Whether the canvas holding the keys has a keymap open that keeps `e` from the bindings outside it: what a
 *  dispatcher with no canvas under `yieldKeys` leaves to that canvas. */
export function keptByHeldKeymap(e: KeyboardEvent): boolean {
  for (const core of HOLDERS.keys()) if (keptBy(core, e)) return true;
  return false;
}

/** A text field's chord is never a keymap's. */
function keptBy(core: DispatchCore, e: KeyboardEvent): boolean {
  if (!core.canvas || !core.holdsKeys() || isEditableTarget(e.target) || !core.keymaps()?.innermost()) return false;
  const { keyEv } = keystrokeEvents(e, { altKey: e.altKey, ctrlKey: e.ctrlKey });
  const ctx = { ...core.ctxNow(), keyReach: { held: true, over: false } };
  return keptByKeymap(keyEv, ctx, (ev) => bindsInKeymap(ev, ctx, NONE_ENGAGED));
}
