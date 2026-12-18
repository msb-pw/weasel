/** An `actions` leaf's rows take the order the leaf saves, through the same `resolveOrder` a settings form uses. */
import { describe, expect, it } from 'vitest';
import { pref } from '@weasel-js/prefs-schema';
import type { Action } from '../interactions/actions/action';
import { resolveSchemaMenu } from './resolveMenu';

const invoker = { timing: 'immediate' as const, run: () => {} };
const actions: Action[] = [
  { id: 'align', label: 'Align', group: 'arrange', invoker, variants: [
    { key: 'l', label: 'Left', params: {} },
    { key: 'r', label: 'Right', params: {} },
  ] },
  { id: 'front', label: 'Front', group: 'arrange', invoker },
  // Its key is the Left variant's.
  { id: 'align:l', label: 'Left too', group: 'arrange', invoker },
];

const drawn = (order?: string[]): string[] =>
  resolveSchemaMenu(
    { name: '', children: { bar: pref.actions('arrange', order && { order }) } },
    { actions: () => actions, depsFor: () => undefined, trigger: () => true },
  ).map((e) => (e.kind === 'separator' ? '---' : e.label));

describe('an actions leaf in a menu', () => {
  it('draws registry order with no order, and the named keys first with one', () => {
    expect(drawn()).toEqual(['Left', 'Right', 'Front', 'Left too']);
    expect(drawn(['front', 'align:r', 'gone'])).toEqual(['Front', 'Right', 'Left', 'Left too']);
  });

  it('keeps both rows sharing a key, together where the order names it and in registry order where it does not', () => {
    expect(drawn(['align:l'])).toEqual(['Left', 'Left too', 'Right', 'Front']);
    expect(drawn(['front'])).toEqual(['Front', 'Left', 'Right', 'Left too']);
  });
});
