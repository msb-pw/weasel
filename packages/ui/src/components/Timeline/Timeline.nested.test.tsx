import { beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import type { SampledTrack, Track } from '@weasel-js/animator';
import { renderWithIcons } from '../../testing/withIcons';
import { Timeline } from './Timeline';

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 500, bottom: 20, width: 500, height: 20, toJSON: () => {} } as DOMRect;
  };
});

const tracks = (): Track[] => ([
  { kind: 'sampled', label: 'x', keys: [{ t: 0, value: 0 }, { t: 500, value: 10 }], onTick: () => {} },
] as Track[]);

const base = { duration: 1000, playhead: 0, onSeek: () => {}, selection: { trackPath: [0], keyIndex: 1 } };
const times = (tell: ReturnType<typeof vi.fn<(next: Track[]) => void>>) => tell.mock.calls.map(([next]) => (next[0] as SampledTrack<number>).keys.map((k) => k.t));

/** A timeline whose key editor holds another of the same tracks, each with its second key selected. */
function nested(readOnly = false) {
  const [outer, inner] = [vi.fn<(next: Track[]) => void>(), vi.fn<(next: Track[]) => void>()];
  renderWithIcons(
    <Timeline {...base} tracks={tracks()} onChange={outer} renderKeyEditor={() => <Timeline {...base} tracks={tracks()} onChange={inner} readOnly={readOnly} />} />,
  );
  const [outerRoot, innerRoot] = screen.getAllByTestId('timeline-root');
  const innerKey = within(innerRoot!).getAllByTestId('timeline-key')[1]!;
  const outerKey = within(outerRoot!).getAllByTestId('timeline-key').filter((k) => !innerRoot!.contains(k))[1]!;
  return { outer, inner, outerKey, innerKey };
}

describe('a timeline in another’s key editor, of the same tracks', () => {
  it('steps and deletes a key only in the timeline it is pressed in', () => {
    const { outer, inner, outerKey, innerKey } = nested();
    fireEvent.keyDown(innerKey, { key: 'ArrowRight' });
    fireEvent.keyDown(innerKey, { key: 'Delete' });
    expect(times(inner)).toEqual([[0, 510], [0]]);
    expect(outer).not.toHaveBeenCalled();
    inner.mockClear();
    fireEvent.keyDown(outerKey, { key: 'Delete' });
    expect(times(outer)).toEqual([[0]]);
    expect(inner).not.toHaveBeenCalled();
  });

  it('deletes no outer key for a press in an inner timeline that refuses it', () => {
    const { outer, inner, innerKey } = nested(true);
    fireEvent.keyDown(innerKey, { key: 'Delete' });
    expect(inner).not.toHaveBeenCalled();
    expect(outer).not.toHaveBeenCalled();
  });

  it('drags a key only in the timeline it is pressed in', () => {
    const { outer, inner, innerKey } = nested();
    fireEvent.pointerDown(innerKey, { clientX: 250, clientY: 10, button: 0, buttons: 1, pointerId: 1 });
    fireEvent.pointerMove(document, { clientX: 300, clientY: 10, buttons: 1, pointerId: 1 });
    fireEvent.pointerUp(document, { clientX: 300, clientY: 10, buttons: 0, pointerId: 1 });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });
});
