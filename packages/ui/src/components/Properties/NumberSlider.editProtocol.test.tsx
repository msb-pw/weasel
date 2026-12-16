import { describe, expect, it } from 'vitest';
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { logScale } from '@weasel-js/scale';
import { describeEditProtocol, type DragPoint, type EditSubject } from '../../testing/describeEditProtocol.fixtures';
import { holdScope } from '../Disabled';
import { PropertyControl, PropertyField } from './PropertyField';

const track = () => screen.getByRole<HTMLInputElement>('slider');
const readout = () => screen.getByRole<HTMLInputElement>('spinbutton');
const at = (clientX: number) => ({ clientX, clientY: 0 });
/** A browser sends an input only where the value moves. */
const slide = ({ clientX }: DragPoint) => {
  if (track().value !== String(clientX)) fireEvent.input(track(), { target: { value: String(clientX) } });
};
const native = { input: slide, change: () => { fireEvent.change(track()); } };

// Held from around it: the field's own `readOnly` draws a plain readout in the slider's place.
const row: EditSubject<number> = {
  value: 20,
  render: (value, { onInput, onChange, onCancel }, hold) => holdScope(hold, (
    <PropertyField
      kind="number" control="slider" label="Width" min={0} max={100} value={value}
      onInput={onInput} onChange={onChange!} onCancel={onCancel}
    />
  )),
  drawn: () => [track().value, readout().value],
};

describeEditProtocol("a number row's slider", {
  ...row,
  drag: { target: track, from: at(20), to: at(40), past: at(60), native },
  key: { target: readout, key: 'ArrowUp' },
});

describeEditProtocol("a number row's readout", {
  ...row,
  drafts: 'told at commit',
  entry: {
    enter: (text) => { act(() => readout().focus()); fireEvent.change(readout(), { target: { value: text } }); },
    from: '20', to: '40', past: '60',
    leave: () => fireEvent.blur(readout()), escape: () => fireEvent.keyDown(readout(), { key: 'Escape' }), unmount: 'commits',
  },
});

// At a log track's middle, so its thumb starts at 0.5 exactly.
describeEditProtocol("a number cell's slider on a scale", {
  ...row,
  value: 10,
  render: (value, { onInput, onChange, onCancel }, hold) => (
    <PropertyControl
      kind="number" control="slider" name="Count" min={1} max={100} scale={logScale} value={value}
      onInput={onInput} onChange={onChange!} onCancel={onCancel} disabled={hold.disabled || hold.readOnly}
    />
  ),
  drag: { target: track, from: at(0.5), to: at(0.6), past: at(0.7), native },
  key: { target: track, key: 'ArrowRight' },
});

describe("a number row's slider", () => {
  const mount = (value: number | undefined, more: { unset?: boolean; commitOnly?: boolean } = {}) => {
    const { unset, commitOnly } = more;
    const calls: unknown[] = [];
    const ui = (readOnly: boolean) => (
      <PropertyField
        kind="number" control="slider" label="Width" min={0} max={100} value={value} readOnly={readOnly} unset={unset}
        onInput={commitOnly ? undefined : (n) => calls.push(n)} onChange={(n) => calls.push(['change', n])} onCancel={() => calls.push('cancel')}
      />
    );
    const { rerender } = render(ui(false));
    return { calls, refuse: () => rerender(ui(true)) };
  };

  it('keeps a native step from a drag under way', () => {
    const { calls } = mount(20);
    const press = (key: string) => {
      const event = createEvent.keyDown(track(), { key });
      fireEvent(track(), event);
      return event.defaultPrevented;
    };
    expect(press('ArrowRight')).toBe(false);
    fireEvent.pointerDown(track(), { pointerId: 1, button: 0 });
    slide(at(40));
    expect(press('ArrowRight')).toBe(true);
    fireEvent.pointerUp(track(), { pointerId: 1 });
    expect(calls).toEqual([40, ['change', 40]]);
    expect(press('ArrowRight')).toBe(false);
  });

  it('cancels a drag when the field itself turns read-only', () => {
    const { calls, refuse } = mount(20);
    fireEvent.pointerDown(track(), { pointerId: 1, button: 0 });
    slide(at(40));
    refuse();
    expect(calls).toEqual([40, 20, 'cancel']);
  });

  it('puts back the exact value a drag began from, where the track draws only its steps', () => {
    const { calls } = mount(20.4);
    fireEvent.pointerDown(track(), { pointerId: 1, button: 0 });
    slide(at(40));
    fireEvent.keyDown(track(), { key: 'Escape' });
    expect(calls).toEqual([40, 20.4, 'cancel']);
  });

  it('cancels with no value to put back where the field held none', () => {
    const { calls } = mount(undefined);
    fireEvent.pointerDown(track(), { pointerId: 1, button: 0 });
    slide(at(40));
    fireEvent.keyDown(track(), { key: 'Escape' });
    expect(calls).toEqual([40, 'cancel']);
  });

  it('commits the end of its track where the field held none', () => {
    const { calls } = mount(undefined, { commitOnly: true });
    fireEvent.pointerDown(track(), { pointerId: 1, button: 0 });
    slide(at(40));
    slide(at(0));
    fireEvent.pointerUp(track(), { pointerId: 1 });
    expect(calls).toEqual([['change', 0]]);
  });

  it("draws a commit-only caller's drag of an unset field over its fallback", () => {
    const { calls } = mount(20, { unset: true, commitOnly: true });
    fireEvent.pointerDown(track(), { pointerId: 1, button: 0 });
    slide(at(40));
    expect([track().value, readout().value]).toEqual(['40', '40']);
    fireEvent.pointerUp(track(), { pointerId: 1 });
    expect(calls).toEqual([['change', 40]]);
    expect(screen.queryByRole('spinbutton')).toBeNull();
  });

  it.each(['20.0', 'wide'])('cancels a readout left at %s, sending no preview', (text) => {
    const { calls } = mount(20);
    act(() => readout().focus());
    fireEvent.change(readout(), { target: { value: text } });
    fireEvent.blur(readout());
    expect(calls).toEqual(['cancel']);
  });
});
