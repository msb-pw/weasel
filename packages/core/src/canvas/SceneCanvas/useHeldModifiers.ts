/** The modifier keys held, for a surface's rule context and its `heldModifiers` dep. */
import { useMemo } from 'react';
import type { HeldModifiers } from '../../core/modifierState';
import { useKeyState } from '../../input/useKeyState';

/** The modifiers held anywhere in the window, a text field included: a rule
 *  is asked about the keyboard, not about where focus is. `subscribe` reports
 *  a modifier going down or up and no other key. `<SceneCanvas>` publishes one
 *  as the `heldModifiers` dep; a host of its own does with
 *  `useDepSource('heldModifiers', () => held)`. */
export function useHeldModifiers(): HeldModifiers {
  const keys = useKeyState({ skipInEditable: false });
  return useMemo(() => ({
    get: keys.modifiers,
    subscribe(listener) {
      let held = keys.modifiers();
      return keys.subscribe(() => {
        const now = keys.modifiers();
        if (now === held) return;
        held = now;
        listener();
      });
    },
  }), [keys]);
}
