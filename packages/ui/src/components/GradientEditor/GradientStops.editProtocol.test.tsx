import { describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import type { GradientPaint, Paint } from '@weasel-js/paint';
import { describeEditProtocol, type EditSubject } from '../../testing/describeEditProtocol.fixtures';
import { renderWithIcons } from '../../testing/withIcons';
import { stubRect } from '../Slider/testing/stubRect';
import { GradientEditor } from './GradientEditor';

const RAMP: GradientPaint = {
  kind: 'linear-gradient', from: { x: 0, y: 0 }, to: { x: 100, y: 0 }, units: 'local',
  stops: [{ offset: 0.25, color: '#ff0000ff' }, { offset: 0.5, color: '#00ff00ff' }, { offset: 1, color: '#0000ffff' }],
};

const handle = (place: number) => {
  stubRect(document.querySelector('[data-slider-rail]')!, { left: 0, width: 200 });
  return screen.getByRole('slider', { name: `Gradient stop ${place}` });
};
const opacity = () => screen.getByLabelText<HTMLInputElement>('Stop 1 opacity');
const at = (clientX: number) => ({ clientX, clientY: 12 });

const subject: EditSubject<GradientPaint> = {
  value: RAMP,
  render: (value, { onInput, onChange, onCancel }, hold) => (
    <GradientEditor
      value={value} onInput={onInput as (next: Paint) => void} onChange={onChange as (next: Paint) => void} onCancel={onCancel} {...hold}
    />
  ),
  drawn: () => [
    handle(1).getAttribute('aria-valuenow'), handle(1).querySelector<HTMLElement>('[data-stop]')!.style.getPropertyValue('--stop'),
  ],
  without: (paint) => ({ ...paint, stops: paint.stops.slice(1) }),
  elsewhere: (paint) => ({ ...paint, interpolate: 'oklab', stops: paint.stops.map((stop, i) => (i === 2 ? { offset: 0.9, color: '#123456ff' } : stop)) }),
};

describeEditProtocol('GradientStops, a stop on its track,', {
  ...subject,
  drag: { target: () => handle(1), from: at(50), to: at(60), past: at(70), second: () => handle(2) },
  key: { target: () => handle(1), key: 'ArrowRight' },
});

describeEditProtocol("GradientStops, a stop's opacity,", {
  ...subject,
  drag: {
    target: opacity, from: at(100), to: at(60), past: at(30),
    // A browser sends an input only where the value moves.
    native: {
      input: ({ clientX }) => { if (opacity().value !== String(clientX)) fireEvent.input(opacity(), { target: { value: String(clientX) } }); },
      change: () => { fireEvent.change(opacity()); },
    },
  },
});

describeEditProtocol("GradientStops, a stop's color,", {
  ...subject,
  entry: {
    enter: (rgb) => fireEvent.input(screen.getByLabelText('Stop 1'), { target: { value: rgb } }),
    from: '#ff0000', to: '#112233', past: '#445566',
    leave: () => fireEvent.blur(screen.getByLabelText('Stop 1')), unmount: 'cancels',
  },
});

describe('GradientStops edits', () => {
  it('refuses a Delete while a stop is dragged, and removes one as a preview and its commit', () => {
    const calls: [string, number][] = [];
    const count = (kind: string) => (next: Paint) => { calls.push([kind, (next as GradientPaint).stops.length]); };
    renderWithIcons(<GradientEditor value={RAMP} onInput={count('input')} onChange={count('change')} />);
    const pressed = handle(1);
    fireEvent.pointerDown(pressed, { ...at(50), pointerId: 1, button: 0 });
    fireEvent.pointerMove(pressed, { ...at(60), pointerId: 1 });
    fireEvent.keyDown(handle(2), { key: 'Delete' });
    expect(calls).toEqual([['input', 3]]);
    fireEvent.keyDown(pressed, { key: 'Escape' });
    calls.length = 0;
    fireEvent.keyDown(handle(2), { key: 'Delete' });
    expect(calls).toEqual([['input', 2], ['change', 2]]);
  });

  it('puts a stop back on its own when the selection moves mid-pick', () => {
    const seen = vi.fn();
    renderWithIcons(<GradientEditor value={RAMP} onInput={seen} onChange={() => {}} onCancel={() => seen('cancel')} />);
    fireEvent.input(screen.getByLabelText('Stop 1'), { target: { value: '#112233' } });
    fireEvent.focus(handle(2));
    expect(seen.mock.calls.slice(1)).toEqual([[RAMP], ['cancel']]);
  });
});
