import type { EventModifiers, InputEvent } from '../ui/inputEvent';
import { isApplePlatform, modHeld, modKey } from '../ui/platform';
import { getGestureDescriptor, type GestureName } from './gestures';
import { keyRouteName } from './keyRouteGrammar';
import type { ParsedModifiers, ParsedRoute, PhaseAtom } from './routeGrammar';

/** Any tool, in any phase: an event does not say which tool a binding for it would belong to. */
const ANY_PHASE: readonly PhaseAtom[] = [{ channel: '*', phase: '*' }];

/** The modifiers an event holds, each required. The platform's command key, Cmd or Ctrl, is written `mod`; the
 *  other of the two, such as Ctrl on a Mac, keeps its own name. */
export function heldModifiersOf(e: EventModifiers, apple: boolean = isApplePlatform()): ParsedModifiers {
  const mods: ParsedModifiers = {};
  if (modHeld(e, apple)) mods.mod = 'required';
  if (e.shiftKey) mods.shift = 'required';
  if (e.altKey) mods.alt = 'required';
  if (modHeld(e, !apple)) mods[modKey(!apple)] = 'required';
  return mods;
}

/** The gesture an event is, with its arg, or `null` for an event that is no gesture. */
function gestureOf(e: InputEvent): { gesture: GestureName; arg?: string } | null {
  switch (e.kind) {
    // A press goes out twice: once at once, and again as the start of a drag once it travels.
    case 'pointerdown': return e.stage === 'press' ? { gesture: 'pointerDown' } : { gesture: 'drag', arg: e.pointerButton ?? 'primary' };
    case 'click': return { gesture: 'click' };
    case 'doubleclick': return { gesture: 'doubleClick' };
    case 'contextmenu': return { gesture: 'contextMenu' };
    case 'longpress': return { gesture: 'longPress' };
    case 'wheel': return { gesture: 'wheel', arg: e.deltaY < 0 ? 'up' : e.deltaY > 0 ? 'down' : '*' };
    case 'key': return { gesture: 'keyDown', arg: keyRouteName(e.key) };
    case 'multitouch': return { gesture: 'multiTouch', arg: String(e.fingers) };
    case 'multitouchtap': return { gesture: 'multiTouchTap', arg: String(e.fingers) };
    default: return null;
  }
}

/**
 * The route an input event matches, as narrow as a route can write it: its gesture and arg, and the modifiers it
 * holds ({@link heldModifiersOf}). It leaves the phase and the target open, since which tool is active and what is
 * under the pointer are for the surface to say. `null` for an event no route matches, such as a pointer move.
 */
export function inputRouteOf(e: InputEvent, apple: boolean = isApplePlatform()): ParsedRoute | null {
  const found = gestureOf(e);
  if (!found) return null;
  return {
    phases: ANY_PHASE,
    gesture: found.gesture,
    arg: found.arg,
    target: getGestureDescriptor(found.gesture).hasTarget ? '*' : undefined,
    modifiers: heldModifiersOf(e, apple),
  };
}
