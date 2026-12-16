import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { isApplePlatform } from '@weasel-js/gestures';
import type { PrefOrder } from '@weasel-js/prefs';
import { Bar } from './Bar';

// jsdom lays nothing out: every marked unit is 40 px wide, side by side along x in document order, so the outer
// bar's `a` is at 0, its `b` at 40, the inner bar's three in it from 80 to 200, and the outer `c` at 200.
const realRect = Element.prototype.getBoundingClientRect;
beforeAll(() => {
  Element.prototype.getBoundingClientRect = function box(this: Element) {
    const i = Array.from(this.ownerDocument.querySelectorAll('[data-bar-unit]')).indexOf(this);
    const left = i < 0 ? 0 : i * 40;
    const width = i < 0 ? 0 : 40;
    return { x: left, y: 0, left, top: 0, right: left + width, bottom: 20, width, height: 20, toJSON: () => {} } as DOMRect;
  };
});
afterAll(() => {
  Element.prototype.getBoundingClientRect = realRect;
});
afterEach(cleanup);

const MOD: Record<string, boolean> = isApplePlatform() ? { metaKey: true } : { ctrlKey: true };
const KEYS = ['a', 'b', 'c'];
type Told = (order: PrefOrder) => void;

/** A bar of `a`, `b` and `c` in a bar of the same keys, in its `b`, each keeping the order it is told of. */
function Nested({ outer, inner }: { outer?: Told; inner?: Told }) {
  const [outerKeys, setOuter] = useState<readonly string[]>(KEYS);
  const [innerKeys, setInner] = useState<readonly string[]>(KEYS);
  const told = (keep: (keys: readonly string[]) => void, tell: Told | undefined) => tell && ((o: PrefOrder) => { keep(o['']!); tell(o); });
  return (
    <Bar label="Outer" onReorder={told(setOuter, outer)}>
      {outerKeys.map((key) => (key === 'b' ? (
        <Bar key={key} label="Inner" onReorder={told(setInner, inner)}>
          {innerKeys.map((k) => <button key={k} type="button">{`inner ${k}`}</button>)}
        </Bar>
      ) : <button key={key} type="button">{`outer ${key}`}</button>))}
    </Bar>
  );
}

const button = (name: string) => screen.getByRole('button', { name });
const alt = (el: Element, key: string) => fireEvent.keyDown(el, { key, altKey: true });
const at = (x: number) => ({ pointerId: 1, button: 0, buttons: 1, pointerType: 'mouse', clientX: x, clientY: 10, ...MOD });

function drag(el: Element, from: number, to: number) {
  fireEvent.pointerDown(el, at(from));
  fireEvent.pointerMove(document, at(to));
  fireEvent.pointerUp(document, { ...at(to), buttons: 0 });
}

describe('a bar nested in a bar of the same keys', () => {
  it('moves the outer bar’s own unit by the outer bar’s own middles', () => {
    const [outer, inner] = [vi.fn<Told>(), vi.fn<Told>()];
    render(<Nested outer={outer} inner={inner} />);
    drag(button('outer c'), 220, 50);
    expect(outer.mock.calls).toEqual([[{ '': ['a', 'c', 'b'] }]]);
    expect(inner).not.toHaveBeenCalled();
  });

  it('leaves a drag on the inner bar’s unit to the inner bar', () => {
    const [outer, inner] = [vi.fn<Told>(), vi.fn<Told>()];
    render(<Nested outer={outer} inner={inner} />);
    drag(button('inner a'), 100, 150);
    expect(inner.mock.calls).toEqual([[{ '': ['b', 'a', 'c'] }]]);
    expect(outer).not.toHaveBeenCalled();
  });

  it('leaves Alt+arrow on the inner bar’s unit to the inner bar', () => {
    const [outer, inner] = [vi.fn<Told>(), vi.fn<Told>()];
    render(<Nested outer={outer} inner={inner} />);
    alt(button('inner a'), 'ArrowRight');
    expect(inner.mock.calls).toEqual([[{ '': ['b', 'a', 'c'] }]]);
    expect(outer).not.toHaveBeenCalled();
  });

  it('gives focus back to the outer unit it moved, not to the inner one of that key', () => {
    render(<Nested outer={() => {}} inner={() => {}} />);
    button('outer a').focus();
    alt(button('outer a'), 'ArrowRight');
    expect(button('outer a')).toHaveFocus();
  });

  it('names the shortcuts of each unit once, and none of the outer bar’s on the inner bar’s controls', () => {
    const { rerender } = render(<Nested outer={() => {}} inner={() => {}} />);
    const keys = 'Alt+ArrowLeft Alt+ArrowRight';
    expect(button('outer a')).toHaveAttribute('aria-keyshortcuts', keys);
    expect(button('inner a')).toHaveAttribute('aria-keyshortcuts', keys);
    rerender(<Nested outer={() => {}} />);
    expect(button('inner b')).not.toHaveAttribute('aria-keyshortcuts');
  });

  it('moves the outer unit holding an inner bar that reorders nothing', () => {
    const outer = vi.fn<Told>();
    render(<Nested outer={outer} />);
    // Only the outer units are marked, so `b` is at 40 and `c` at 80.
    drag(button('inner c'), 60, 110);
    alt(button('inner c'), 'ArrowLeft');
    expect(outer.mock.calls).toEqual([[{ '': ['a', 'c', 'b'] }], [{ '': ['a', 'b', 'c'] }]]);
  });
});
