import { describe, it, expect, vi } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { act } from '@testing-library/react';
import { percent, tag, type Tagged } from '@weasel-js/quantity';
import { Slider } from './Slider';
import { describeEditProtocol, type EditSubject } from '../../testing/describeEditProtocol.fixtures';
import { stubRect } from './testing/stubRect';
import type { Thumb } from './types';

// The edit protocol, docs/conventions.md "Edit callbacks", as Slider keeps it.

function setup(ui: React.ReactElement) {
  const r = render(ui);
  const thumb = () => r.container.querySelector<HTMLElement>('[role="slider"]')!;
  stubRect(thumb().parentElement!, { left: 0, width: 200 });
  const press = (x = 100) => fireEvent.pointerDown(thumb(), { clientX: x, clientY: 12, pointerId: 1, button: 0 });
  const move = (x: number) => fireEvent.pointerMove(document, { clientX: x, clientY: 12, pointerId: 1 });
  const release = (x: number) => fireEvent.pointerUp(document, { clientX: x, clientY: 12, pointerId: 1 });
  return { ...r, thumb, press, move, release };
}

const THUMBS: Thumb[] = [{ value: 20 }, { value: 50 }, { value: 80 }];
const thumbAt = (i: number) => {
  const rail = document.querySelector<HTMLElement>('[data-slider-rail]')!;
  stubRect(rail, { left: 0, width: 200 });
  return rail.querySelectorAll<HTMLElement>(':scope > [role="slider"]')[i]!;
};
const at = (clientX: number, shiftKey?: boolean) => ({ clientX, clientY: 12, ...(shiftKey ? { shiftKey } : {}) });
const subject: EditSubject<Thumb[]> = {
  value: THUMBS,
  render: (thumbs, cb, hold) => (
    <Slider min={0} max={100} step={1} thumbs={thumbs} allowShiftAll regionDrag renderRegion={() => <span />} {...cb} {...hold} />
  ),
  drawn: () => [0, 1, 2].map((i) => thumbAt(i)?.getAttribute('aria-valuenow')),
  without: (thumbs) => thumbs.slice(1),
};

describeEditProtocol<Thumb[]>('Slider thumb', {
  ...subject,
  drag: { target: () => thumbAt(1), from: at(100), to: at(110), past: at(120), second: () => thumbAt(2) },
  key: { target: () => thumbAt(1), key: 'ArrowRight' },
  elsewhere: ([a, b]) => [a!, b!, { value: 90 }],
});

describeEditProtocol<Thumb[]>('Slider region', {
  ...subject,
  drag: {
    target: () => { thumbAt(0); return document.querySelector('[data-slider-region="1"]')!; },
    from: at(70), to: at(90), past: at(110), second: () => thumbAt(2),
  },
  elsewhere: ([a, b]) => [a!, b!, { value: 90 }],
});

describeEditProtocol<Thumb[]>('Slider, all its thumbs together,', {
  ...subject,
  drag: { target: () => thumbAt(1), from: at(100, true), to: at(110, true), past: at(120, true), second: () => thumbAt(2) },
});

describe('Slider drag on a thumb off its step grid', () => {
  const off = () => {
    const calls: unknown[] = [];
    const r = setup(
      <Slider
        min={0} max={10} step={1} thumbs={[{ value: 4.2 }]}
        onInput={(t) => calls.push(['input', t[0]!.value])} onChange={(t) => calls.push(['change', t[0]!.value])} onCancel={() => calls.push('cancel')}
      />,
    );
    return { ...r, calls };
  };

  it('sends nothing for a press released where it landed', () => {
    const { press, release, calls } = off();
    press(84);
    release(84);
    expect(calls).toEqual([]);
  });

  it('cancels back at the press point, and commits the step beside it', () => {
    const { press, move, release, calls } = off();
    press(84);
    move(104);
    release(84);
    expect(calls).toEqual([['input', 5], ['input', 4.2], 'cancel']);
    calls.length = 0;
    press(84);
    release(82);
    expect(calls).toEqual([['input', 4], ['change', 4]]);
  });
});

describe('Slider thumb ids', () => {
  const A = { id: 'a', value: 20 };
  const B = { id: 'b', value: 60 };
  const ui = (thumbs: Thumb[], onChange: (next: Thumb[]) => void, onCancel?: () => void) => (
    <Slider min={0} max={100} thumbs={thumbs} onInput={() => {}} onChange={onChange} onCancel={onCancel} />
  );

  it.each<[string, Thumb[], Thumb[]]>([
    ['a reorder', [B, A], [B, { id: 'a', value: 40 }]],
    ['a thumb added before it', [{ id: 'c', value: 0 }, A, B], [{ id: 'c', value: 0 }, { id: 'a', value: 40 }, B]],
  ])('follow the dragged thumb through %s', (_, later, committed) => {
    const onChange = vi.fn();
    const { press, move, release, rerender } = setup(ui([A, B], onChange));
    press(40);
    move(60);
    rerender(ui(later, onChange));
    release(80);
    expect(onChange.mock.calls).toEqual([[committed]]);
  });

  it('end the drag when its own thumb goes, though another takes its place', () => {
    const onChange = vi.fn();
    const onCancel = vi.fn();
    const { press, move, release, rerender } = setup(ui([A, B], onChange, onCancel));
    press(40);
    move(60);
    rerender(ui([{ id: 'c', value: 0 }, B], onChange, onCancel));
    release(80);
    expect(onChange).not.toHaveBeenCalled();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

describe('Slider edit protocol', () => {
  it('a commit-only consumer sees the drag and gets one commit at its end', () => {
    const onChange = vi.fn();
    const { thumb, press, move, release } = setup(
      <Slider min={0} max={1} step={0.01} thumbs={[{ value: 0.5 }]} onChange={onChange} />,
    );
    press();
    move(130);
    move(150);
    expect(thumb().getAttribute('aria-valuenow')).toBe('0.75');
    expect(onChange).not.toHaveBeenCalled();
    release(150);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0][0][0].value).toBeCloseTo(0.75, 2);
    // The draft is gone: the slider draws the prop, which this consumer never wrote.
    expect(thumb().getAttribute('aria-valuenow')).toBe('0.5');
  });

  it("keeps a commit-only drag's draft over tagged thumbs the consumer rebuilds as it re-renders", () => {
    let rerender = () => {};
    function Host() {
      const [, setTick] = useState(0);
      rerender = () => setTick((t) => t + 1);
      return <Slider<Thumb<Tagged>> min={0} max={1} step={0.01} thumbs={[{ value: tag(0.5, percent()) }]} onChange={() => {}} />;
    }
    const { thumb, press, move } = setup(<Host />);
    press();
    move(150);
    expect(thumb().getAttribute('aria-valuenow')).toBe('0.75');
    act(() => rerender());
    expect(thumb().getAttribute('aria-valuenow')).toBe('0.75');
  });

  it('draws what the consumer normalized a preview to', () => {
    const commits: number[] = [];
    function Clamped() {
      const [thumbs, setThumbs] = useState<Thumb[]>([{ value: 0.5 }]);
      const norm = (next: Thumb[]) => next.map(t => ({ ...t, value: Math.min(t.value, 0.6) }));
      return (
        <Slider
          min={0} max={1} step={0.01} thumbs={thumbs}
          onInput={next => setThumbs(norm(next))}
          onChange={next => { const n = norm(next); commits.push(n[0].value); setThumbs(n); }}
        />
      );
    }
    const { thumb, press, move, release } = setup(<Clamped />);
    press();
    move(180);
    expect(thumb().getAttribute('aria-valuenow')).toBe('0.6');
    release(180);
    expect(commits).toEqual([0.6]);
    expect(thumb().getAttribute('aria-valuenow')).toBe('0.6');
  });

  it('draws what a commit-only consumer normalized the commit to', () => {
    function Rounded() {
      const [v, setV] = useState(0.5);
      return <Slider min={0} max={1} step={0.01} thumbs={[{ value: v }]} onChange={next => setV(Math.round(next[0].value * 4) / 4)} />;
    }
    const { thumb, press, move, release } = setup(<Rounded />);
    press();
    move(132);
    release(132);
    expect(thumb().getAttribute('aria-valuenow')).toBe('0.75');
  });
});
