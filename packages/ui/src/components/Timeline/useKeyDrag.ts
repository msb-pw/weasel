import { useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { useKitSetting, useLatest } from '@weasel-js/react';
import { sliderAt, spanMap, type Edit } from '@weasel-js/ui-input';
import { useSnapRadiusPx } from '../../snap';
import type { TimeWindow } from './timeScale';
import { isPrimaryPress, pastDragThreshold } from '@weasel-js/gestures';
import { alongTrack } from '../../alongTrack';
import type { KeyPatch } from './keyPart';
import type { LaneDrag, LaneEdits } from './useTrackEdits';

/** What a lane's pointer reads: its track, the window laid across it, and the keys on it. */
export interface KeyDragArgs {
  trackRef: RefObject<HTMLDivElement | null>;
  window: TimeWindow;
  /** Where the row's own time starts on the ruler. */
  offset: number;
  /** The ruler time no key moves past, the end of what the ruler can show. Default `Infinity`. */
  limit?: number;
  /** Ruler times a dragged key is pulled onto, as they are when it is pressed. */
  snapTimes: readonly number[];
  /** The row's key times, in its own time. */
  times: readonly number[];
  onSelect: (keyIndex: number) => void;
  laneEdits: LaneEdits;
  own: LaneDrag;
}

/**
 * A lane as a slider track windowed onto the timeline: `msAt` is the row's own time under a pointer, and
 * `onKeyPointerDown` drags a key along it, pulled onto `snapTimes` unless Alt is held. `drag` is where the dragged
 * key would land, drawn whether or not the consumer takes previews, with the key times it began from.
 */
export function useKeyDrag(a: KeyDragArgs) {
  const { trackRef, window: win, offset, limit = Infinity, snapTimes, times, onSelect, laneEdits, own } = a;
  const [placed, setPlaced] = useState<{ edit: Edit<KeyPatch>; keyIndex: number; t: number; times: readonly number[] } | null>(null);
  const drag = placed?.edit.open ? placed : null;
  const snapRadiusPx = useSnapRadiusPx();
  const dragPx = useKitSetting('gestures.dragPx');

  // The track reads ruler times, which `snapTimes` are; the row's keys are measured from its own start.
  const track = { min: offset, max: Math.max(offset, limit), ...spanMap(win) };
  const msAt = (clientX: number): number => sliderAt(alongTrack(trackRef.current, clientX)?.f ?? 0, track) - offset;
  // Where key `i` would land with the pointer at `ev`, `grabPx` right of the key's center; `null` while the lane has
  // no width to read a place from (hidden mid-drag). Read as the pointer moves, so a window changed mid-drag places
  // the key where its ghost is drawn. The stops are the ones at press: a consumer echoing the preview back would
  // otherwise add the dragged key's own last time to them. A stop on one of the row's keys lands on that key's own
  // time: `stop - offset` can miss it by a rounding error.
  const at = useLatest((
    ev: { clientX: number; altKey: boolean }, grabPx: number, i: number, stops: readonly number[], keyTimes: readonly number[],
  ): number | null => {
    const placed = alongTrack(trackRef.current, ev.clientX - grabPx);
    if (!placed) return null;
    const { f, width } = placed;
    // Under half a pixel from where it began, the key has not moved: mapping its place back to a time is inexact.
    const own = keyTimes[i]!;
    if (Math.abs(f - track.toFraction(own + offset)) * width < 0.5) return own;
    // An empty window puts every time at one place, where every stop would be in reach.
    const free = ev.altKey || !(win.to > win.from);
    // A stop outside the row's reach is no place its key can land.
    const reach = stops.filter((t) => t >= track.min && t <= track.max);
    const ruler = sliderAt(f, { ...track, stops: reach, pull: snapRadiusPx / width, free });
    return keyTimes.find((k) => k + offset === ruler) ?? ruler - offset;
  });

  const onKeyPointerDown = (i: number) => (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (!isPrimaryPress(e)) return;
    e.stopPropagation();
    // A key drag belongs to the finger that started it: a second finger's press selects nothing and drags nothing.
    if (laneEdits.active) return;
    onSelect(i);
    const edit = laneEdits.begin(i, ['t'], own);
    if (!edit) return;

    const stops = snapTimes;
    // A press that never travels is a click: it selects and moves nothing.
    const start = { clientX: e.clientX, clientY: e.clientY };
    // The key keeps its place under the pointer: one grabbed off its center moves only as far as the pointer does.
    const pressed = alongTrack(trackRef.current, e.clientX);
    const grabPx = pressed ? (pressed.f - track.toFraction(times[i]! + offset)) * pressed.width : 0;
    let dragging = false;
    // No pointer capture — see `Ruler`, same idiom across the timeline.
    laneEdits.drag.start(e.currentTarget, e, edit, (ev) => {
      if (!(dragging ||= pastDragThreshold(start, ev, dragPx))) return undefined;
      const t = at.current(ev, grabPx, i, stops, times);
      if (t === null) return undefined;
      setPlaced({ edit, keyIndex: i, t, times });
      return { t };
    }, { capture: false });
  };

  return { drag, msAt, onKeyPointerDown };
}
