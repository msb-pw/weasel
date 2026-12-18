import { beforeAll, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import type { Keyframe, SampledTrack, TimelineTrack, Track } from '@weasel-js/animator';
import { renderWithIcons } from '../../testing/withIcons';
import { Timeline } from './Timeline';

// Every element is 500×20 over 0..1000 ms, so t maps to x = t / 2.
beforeAll(() => {
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 500, bottom: 20, width: 500, height: 20, toJSON: () => {} } as DOMRect;
  };
});

const nothing = (): void => {};
const sampled = (label: string | undefined, times: number[]): Track =>
  ({ kind: 'sampled', label, keys: times.map((t, i) => ({ t, value: i * 10 })), onTick: nothing }) as Track;
const keysOf = (track: Track): readonly Keyframe<number>[] => (track as SampledTrack<number>).keys;
const copied = (tracks: readonly Track[]): Track[] =>
  tracks.map((t) => ({ ...t, keys: keysOf(t).map((k) => ({ ...k })) }) as Track);

/** A timeline whose owner keeps `keep` of each input. `set` changes its tracks from outside. */
function mount(initial: Track[], mode: 'dope' | 'graph', keep: (next: Track[]) => Track[] = (next) => next) {
  const calls = { onInput: vi.fn(), onChange: vi.fn(), onCancel: vi.fn() };
  const owner = { set: (_: (now: Track[]) => Track[]): void => {}, tracks: initial };
  function Owner() {
    const [tracks, setTracks] = useState(initial);
    owner.set = (f) => act(() => setTracks(f));
    owner.tracks = tracks;
    const take = (next: Track[]): void => setTracks(keep(next));
    return (
      <Timeline
        tracks={tracks} duration={1000} playhead={0} onSeek={nothing} mode={mode}
        onInput={(next) => { calls.onInput(next); take(next); }}
        onChange={(next) => { calls.onChange(next); take(next); }}
        onCancel={calls.onCancel}
      />
    );
  }
  renderWithIcons(<Owner />);
  return { calls, owner };
}

const moveTo = (clientX: number): void => { fireEvent.pointerMove(document, { clientX, clientY: 10, pointerId: 1 }); };
const releaseAt = (clientX: number): void => { fireEvent.pointerUp(document, { clientX, clientY: 10, pointerId: 1 }); };

describe.each(['dope', 'graph'] as const)('a Timeline key drag in %s mode', (mode) => {
  const ghostLane = (): string | null | undefined => document
    .querySelector('[data-keyframe-ghost], [data-testid="timeline-key-ghost"]')?.closest('[data-lane-key]')?.getAttribute('data-lane-key');
  const press = (i: number, clientY = 1.6): void => {
    const key = mode === 'graph' ? document.querySelectorAll('[data-keyframe-index]')[i]! : screen.getAllByTestId('timeline-key')[i]!;
    fireEvent.pointerDown(key, { clientX: 250, clientY, button: 0, pointerId: 1 });
  };

  it.each([
    ['labeled', 'a', 'b', 'c', 1], ['unlabeled', undefined, undefined, undefined, 1],
    ['labeled, with none after it', 'a', 'b', 'c', 2], ['unlabeled, with none after it', undefined, undefined, undefined, 2],
  ])('carries on in its own lane when the track before its own is removed, %s', (_, a, b, c, dragged) => {
    const { calls, owner } = mount([a, b, c].map((label) => sampled(label, [0, 500])), mode);
    press(dragged * 2 + 1);
    moveTo(300);
    expect(ghostLane()).toBe(String(dragged));
    owner.set((now) => now.slice(1));
    expect(calls.onCancel).not.toHaveBeenCalled();
    expect(ghostLane()).toBe(String(dragged - 1));
    moveTo(330);
    releaseAt(330);
    expect(calls.onCancel).not.toHaveBeenCalled();
    expect(calls.onChange).toHaveBeenCalledTimes(1);
    expect(owner.tracks.map((t) => Math.round(keysOf(t)[1]!.t))).toEqual(dragged === 1 ? [660, 500] : [500, 660]);
  });

  it('carries on for an owner that copies the tracks it is sent', () => {
    const { calls, owner } = mount([sampled('a', [0, 900]), sampled('b', [0, 500, 560])], mode, copied);
    press(3, 10);
    moveTo(290);
    moveTo(330);
    releaseAt(330);
    expect(calls.onCancel).not.toHaveBeenCalled();
    expect(calls.onChange).toHaveBeenCalledTimes(1);
    const { keys } = owner.tracks[1] as SampledTrack<number>;
    expect(keys.map((k) => Math.round(k.t))).toEqual([0, 560, 660]);
    // The key is the one pressed, past the neighbor it was dragged over.
    expect(keys.map((k) => k.value)).toEqual([0, 20, 10]);
  });

  it('puts one key back for an owner that copies the tracks it is sent', () => {
    const start = [sampled('a', [0, 900]), sampled('b', [0, 500, 560])];
    const { calls, owner } = mount(start, mode, copied);
    press(3, 10);
    moveTo(330);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(calls.onCancel).toHaveBeenCalledTimes(1);
    expect(owner.tracks).toEqual(start);
  });
});

describe('a Timeline row that outlived the one before it', () => {
  it('stays open while a key in it is dragged', () => {
    const nest = (): Track => ({ kind: 'timeline', at: 0, timeline: { tracks: [sampled('child', [0, 500])] } }) as Track;
    const { calls, owner } = mount([nest(), nest()], 'dope');
    fireEvent.click(screen.getAllByTestId('timeline-disclosure')[1]!);
    owner.set((now) => now.slice(1));
    const keys = document.querySelectorAll('[data-lane-key="0.0"] [data-keyframe-index]');
    fireEvent.pointerDown(keys[1]!, { clientX: 250, clientY: 10, button: 0, pointerId: 1 });
    moveTo(300);
    moveTo(330);
    releaseAt(330);
    expect(calls.onCancel).not.toHaveBeenCalled();
    expect(screen.getByTestId('timeline-disclosure').getAttribute('aria-expanded')).toBe('true');
    expect(Math.round(keysOf((owner.tracks[0] as TimelineTrack).timeline.tracks[0]!)[1]!.t)).toBe(660);
  });
});
