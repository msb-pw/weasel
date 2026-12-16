/** Every way a scrub of the ruler ends, and where each leaves the playhead. */
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TimeRuler } from './TimeRuler';

const realRect = Element.prototype.getBoundingClientRect;
beforeEach(() => {
  Element.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 500, bottom: 24, width: 500, height: 24, toJSON: () => {} }) as DOMRect;
});
afterEach(() => {
  cleanup();
  Element.prototype.getBoundingClientRect = realRect;
});

// 500 px for 1000 ms: 2 ms a pixel.
const SPAN = { from: 0, to: 1000 };
const at = (clientX: number, buttons = 1) => ({ clientX, clientY: 5, pointerId: 1, pointerType: 'mouse', button: 0, buttons });

function scrubbed() {
  const onSeek = vi.fn<(t: number) => void>();
  const view = render(<TimeRuler window={SPAN} bounds={SPAN} playhead={250} onSeek={onSeek} />);
  const ruler = screen.getByTestId('timeline-ruler');
  fireEvent.pointerDown(ruler.firstElementChild!, at(100));
  return { onSeek, ruler, sought: () => onSeek.mock.calls.map(([t]) => t), ...view };
}

describe('a scrub', () => {
  it('seeks at the press, each move and the release', () => {
    const { sought } = scrubbed();
    fireEvent.pointerMove(document, at(150));
    fireEvent.pointerUp(document, at(200, 0));
    expect(sought()).toEqual([200, 300, 400]);
    fireEvent.pointerMove(document, at(300));
    expect(sought()).toHaveLength(3);
  });

  it('goes back where the playhead was on Escape, before or after it moves', () => {
    for (const moved of [false, true]) {
      const { sought, unmount } = scrubbed();
      if (moved) fireEvent.pointerMove(document, at(150));
      fireEvent.keyDown(document.body, { key: 'Escape' });
      fireEvent.pointerMove(document, at(300));
      fireEvent.pointerUp(document, at(300, 0));
      expect(sought()).toEqual(moved ? [200, 300, 250] : [200, 250]);
      unmount();
    }
  });

  it.each<[string, (unmount: () => void) => void]>([
    ['a window blur', () => { fireEvent.blur(window); }],
    ['a lost pointer', () => { fireEvent.pointerCancel(document, { pointerId: 1 }); }],
    ['a new press of the same pointer', () => { fireEvent.pointerDown(document.body, at(0)); }],
    ['an unmount', (unmount) => { unmount(); }],
  ])('stays where it was last sought on %s, and hears no more of the pointer', (_, interrupt) => {
    const { sought, unmount } = scrubbed();
    fireEvent.pointerMove(document, at(150));
    interrupt(unmount);
    fireEvent.pointerMove(document, at(300));
    fireEvent.pointerUp(document, at(300, 0));
    expect(sought()).toEqual([200, 300]);
  });

  it('stays where it was last sought for a release the page never saw, wherever the pointer comes back', () => {
    const { sought } = scrubbed();
    fireEvent.pointerMove(document, at(150));
    fireEvent.pointerMove(document, at(400, 0));
    fireEvent.pointerMove(document, at(450));
    expect(sought()).toEqual([200, 300]);
  });

  it('belongs to the finger that began it', () => {
    const { sought, ruler } = scrubbed();
    fireEvent.pointerDown(ruler, { ...at(400), pointerId: 2 });
    fireEvent.pointerMove(document, { ...at(450), pointerId: 2 });
    fireEvent.pointerUp(document, { ...at(450, 0), pointerId: 2 });
    expect(sought()).toEqual([200]);
    fireEvent.pointerUp(document, at(150, 0));
    expect(sought()).toEqual([200, 300]);
  });

  it('ends with a ruler its own first seek unmounts, and gives Escape back to the page', () => {
    const heard: number[] = [];
    function Page() {
      const [shown, setShown] = useState(true);
      return shown ? <TimeRuler window={SPAN} bounds={SPAN} playhead={250} onSeek={(t) => { heard.push(t); flushSync(() => setShown(false)); }} /> : null;
    }
    render(<Page />);
    fireEvent.pointerDown(screen.getByTestId('timeline-ruler'), at(100));
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true);
    expect(heard).toEqual([200]);
  });

  it('is not sought again by a modifier pressed over a still pointer', () => {
    const { sought } = scrubbed();
    fireEvent.pointerMove(document, at(150));
    fireEvent.keyDown(window, { key: 'Shift', shiftKey: true });
    expect(sought()).toEqual([200, 300]);
  });
});
