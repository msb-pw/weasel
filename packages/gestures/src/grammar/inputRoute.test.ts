import { describe, expect, it } from 'vitest';
import { heldModifiersOf, inputRouteOf } from '../index';
import { formatRoute } from './routeGrammar';
import { routeToSpec } from './routeToSpec';
import { matchSpec } from '../ui/match';
import type { InputEvent } from '../ui/inputEvent';

const NONE = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };

describe('inputRouteOf', () => {
  it('writes a key event as the route it matches, the command key as `mod`', () => {
    const e: InputEvent = { kind: 'key', key: 'z', ...NONE, metaKey: true, shiftKey: true };
    const route = inputRouteOf(e, true)!;
    expect(route).toMatchObject({ gesture: 'keyDown', modifiers: { mod: 'required', shift: 'required' } });
    expect(matchSpec(e, routeToSpec(route), true)).toBe(true);
  });

  it('names Ctrl on an Apple platform as itself, and as `mod` elsewhere', () => {
    expect(heldModifiersOf({ ...NONE, ctrlKey: true }, true)).toEqual({ ctrl: 'required' });
    expect(heldModifiersOf({ ...NONE, ctrlKey: true }, false)).toEqual({ mod: 'required' });
  });

  it('writes a held-back press as a drag of its button, over any target', () => {
    const e: InputEvent = { kind: 'pointerdown', pointerButton: 'secondary', ...NONE, altKey: true };
    expect(formatRoute(inputRouteOf(e, false)!)).toBe(formatRoute({
      phases: [{ channel: '*', phase: '*' }], gesture: 'drag', arg: 'secondary', target: '*', modifiers: { alt: 'required' },
    }));
  });

  it('answers null for an event that is no gesture', () => {
    expect(inputRouteOf({ kind: 'pointerup', ...NONE } as InputEvent, false)).toBeNull();
  });
});
