/** A press that opened a gesture as it went down is spent: nothing else comes of it. */
import { describe, expect, it } from 'vitest';
import { fakeClock } from '../pbt.fixture';
import { createPointerRecognizer } from './pointerRecognizer';
import type { PointerSample } from './samples';
import { LONG_PRESS_MS } from './thresholds';

const MODS = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false };

/** A recognizer whose sink opens a gesture on the press of each pointer in `takes`. */
function harness(...takes: number[]) {
  const clock = fakeClock();
  const log: string[] = [];
  const recognizer = createPointerRecognizer({
    clock,
    sink: {
      dispatch: (ev) => {
        log.push(ev.kind === 'pointerdown' && ev.stage === 'press' ? 'press' : ev.kind);
        return 'unhandled';
      },
      multiTouchInFlight: () => false,
      pressInFlight: (id) => takes.includes(id),
    },
  });
  const at = (pointerId: number, x: number): PointerSample => ({ pointerId, clientX: x, clientY: 0, ...MODS });
  return {
    recognizer, clock, log, at,
    down: (pointerId: number, x: number, pointerType = 'mouse') => recognizer.press({ ...at(pointerId, x), x, y: 0, pointerType }),
  };
}

describe('a press whose gesture is in flight', () => {
  it('opens no drag past the threshold, and its moves still go out', () => {
    const h = harness(1);
    h.down(1, 0);
    h.recognizer.move(h.at(1, 1));
    h.recognizer.move(h.at(1, 50));
    h.recognizer.release(h.at(1, 50));
    expect(h.log).toEqual(['press', 'pointermove', 'pointermove', 'pointerup']);
  });

  it('makes no click in place, and is no first half of a double click', () => {
    const h = harness(1);
    h.down(2, 0);
    h.recognizer.release(h.at(2, 0));
    h.down(1, 0);
    h.recognizer.release(h.at(1, 0));
    h.down(2, 0);
    h.recognizer.release(h.at(2, 0));
    expect(h.log).toEqual(['press', 'pointerup', 'click', 'press', 'pointerup', 'press', 'pointerup', 'click']);
  });

  it('makes no long-press, and still answers for a hold the platform reports', () => {
    const h = harness(1);
    h.down(1, 0, 'touch');
    h.clock.advance(LONG_PRESS_MS * 2);
    expect(h.recognizer.takeHold(1)).toBe(true);
    expect(h.log).toEqual(['press']);
  });

  it('survives a second finger, whose own press is the multitouch', () => {
    const h = harness(1);
    h.down(1, 0, 'touch');
    h.down(2, 40, 'touch');
    h.recognizer.move(h.at(1, 10));
    h.recognizer.release(h.at(2, 40));
    h.recognizer.release(h.at(1, 10));
    expect(h.log).toEqual(['press', 'multitouch', 'pointermove', 'multitouch', 'pointerup', 'pointerup']);
  });
});
