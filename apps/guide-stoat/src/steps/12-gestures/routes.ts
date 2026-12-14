import {
  getGestureDescriptor, isApplePlatform, keyRouteName, modHeld, modKey,
  type EventModifiers, type GestureName, type InputEvent, type ParsedModifiers, type ParsedRoute, type PhaseAtom,
} from '@weasel-js/gestures';

/** Any tool, in any phase: the log cannot know which tool a binding for the input would belong to. */
const ANY_PHASE: readonly PhaseAtom[] = [{ channel: '*', phase: '*' }];

/** The modifiers an event holds, each required. The platform's command key, Cmd or Ctrl, is written `mod`. */
function modifiersOf(e: EventModifiers, apple: boolean): ParsedModifiers {
  const mods: ParsedModifiers = {};
  if (modHeld(e, apple)) mods.mod = 'required';
  if (e.shiftKey) mods.shift = 'required';
  if (e.altKey) mods.alt = 'required';
  // The other of the two, such as Ctrl on a Mac, keeps its own name.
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

/** The route an event matches, as narrow as the log can write it. It leaves the target open: what is under the
 *  pointer is for the canvas to pick. */
export function routeOf(e: InputEvent, apple = isApplePlatform()): ParsedRoute | null {
  const found = gestureOf(e);
  if (!found) return null;
  return {
    phases: ANY_PHASE,
    gesture: found.gesture,
    arg: found.arg,
    target: getGestureDescriptor(found.gesture).hasTarget ? '*' : undefined,
    modifiers: modifiersOf(e, apple),
  };
}
