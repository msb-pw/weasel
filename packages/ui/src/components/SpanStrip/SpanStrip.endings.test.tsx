/** How a hold on a span strip's playhead ends, and what it hears while it lasts. */
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SpanStrip } from './SpanStrip';
import type { SpanStripSpan } from './spanLayout';

const SPANS: SpanStripSpan[] = [{ id: 'a', label: 'a', ms: 600 }, { id: 'b', label: 'b', ms: 400 }];
const rect = () => ({ left: 0, width: 200, top: 0, height: 22, right: 200, bottom: 22, x: 0, y: 0, toJSON: () => ({}) });
const at = (clientX: number, buttons = 1) => ({ clientX, clientY: 5, pointerId: 1, button: 0, buttons });

afterEach(cleanup);

function held() {
  const onSeek = vi.fn<(ms: number, held: boolean) => void>();
  const view = render(<SpanStrip spans={SPANS} at={450} aria-label="lane" onSeek={onSeek} />);
  const slider = screen.getByRole('slider');
  slider.getBoundingClientRect = rect;
  return { onSeek, slider, ...view };
}

describe('a hold on the playhead', () => {
  it.each<[string, () => void]>([
    ['a window blur', () => { fireEvent.blur(window); }],
    ['a lost pointer', () => { fireEvent.pointerCancel(document, { pointerId: 1 }); }],
    ['Escape before it moves', () => { fireEvent.keyDown(document.body, { key: 'Escape' }); }],
  ])('goes back once where it began on %s, and hears no more of the pointer', (_, interrupt) => {
    const { onSeek, slider } = held();
    fireEvent.pointerDown(slider, at(100));
    interrupt();
    fireEvent.pointerMove(document, at(150));
    fireEvent.pointerUp(document, at(150, 0));
    expect(onSeek.mock.calls).toEqual([[500, true], [450, false]]);
  });

  it('goes back where it began when the strip unmounts', () => {
    const { onSeek, slider, unmount } = held();
    fireEvent.pointerDown(slider, at(100));
    unmount();
    expect(onSeek.mock.calls).toEqual([[500, true], [450, false]]);
  });

  it('goes back where it began when the seek itself unmounts the strip', () => {
    const heard: [number, boolean][] = [];
    function Page() {
      const [shown, setShown] = useState(true);
      return shown ? (
        <SpanStrip spans={SPANS} at={450} aria-label="lane" onSeek={(ms, held) => {
          heard.push([ms, held]);
          if (held) flushSync(() => setShown(false));
        }} />
      ) : null;
    }
    render(<Page />);
    const slider = screen.getByRole('slider');
    slider.getBoundingClientRect = rect;
    fireEvent.pointerDown(slider, at(100));
    expect(heard).toEqual([[500, true], [450, false]]);
    expect(fireEvent.keyDown(document.body, { key: 'Escape' })).toBe(true);
  });

  it('lets go where the pointer is next seen when its release was missed', () => {
    const { onSeek, slider } = held();
    fireEvent.pointerDown(slider, at(100));
    fireEvent.pointerMove(document, at(150, 0));
    expect(onSeek.mock.calls).toEqual([[500, true], [750, false]]);
  });

  it('begins from a span as from the bare strip, and follows the pointer off it', () => {
    const { onSeek, slider } = held();
    fireEvent.pointerDown(slider.querySelector('[title="b"]') ?? slider.firstElementChild!, at(160));
    fireEvent.pointerMove(document, at(500));
    fireEvent.pointerUp(document, at(500, 0));
    expect(onSeek.mock.calls).toEqual([[800, true], [1000, true], [1000, false]]);
  });

  // PROXY: jsdom's capture has no consequence. In a browser it keeps the hover and the cursor of what the drag passes
  // over from showing.
  it('captures the pointer to the strip from the press, wherever on it that lands, and lets go of it', () => {
    const { slider } = held();
    const capture = slider.setPointerCapture = vi.fn();
    const letGo = slider.releasePointerCapture = vi.fn();
    fireEvent.pointerDown(slider.firstElementChild!, at(100));
    expect(capture).toHaveBeenCalledWith(1);
    fireEvent.pointerUp(document, at(100, 0));
    expect(letGo).toHaveBeenCalledWith(1);
  });

  it('is not sent again by a modifier pressed over a still pointer', () => {
    const { onSeek, slider } = held();
    fireEvent.pointerDown(slider, at(100));
    fireEvent.pointerMove(document, at(150));
    fireEvent.keyDown(window, { key: 'Shift', shiftKey: true });
    expect(onSeek.mock.calls).toEqual([[500, true], [750, true]]);
  });
});
