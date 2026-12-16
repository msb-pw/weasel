import { useCallback, useMemo, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { clamp } from '@weasel-js/geom';
import { useLatest } from '@weasel-js/react';
import type { ControlEdits } from '@weasel-js/ui-input';
import type { EditDrag } from '../../useEditDrag';
import { DROP_OFF, type SliderGeometry } from './sliderGeometry';
import { draggedValue, shiftedValues, type DragSpan } from './thumbDragValues';
import { thumbLocator, thumbPart, thumbsPart } from './thumbParts';
import type { SliderProps, Thumb } from './types';
import type { useScale, useSpan } from './useSpan';

/** What a dragged or pressed thumb is held by: the span, its bounds and neighbors, and under strict snap the stops. */
export function dragSpanFor(
  span: Pick<ReturnType<typeof useSpan>, 'min' | 'max'>, step: number | undefined, constraint: SliderProps['constraint'],
  scale: Pick<ReturnType<typeof useScale>, 'snap' | 'valueToFraction'>,
): DragSpan {
  const { snap, valueToFraction } = scale;
  return {
    min: span.min, max: span.max, step, ordered: constraint === 'ordered',
    strict: snap.strict ? { stops: snap.stops, toFraction: valueToFraction } : undefined,
  };
}

/** What the drags read: the slider's props, the edits and drag they run in, the span and scale they run over, and the
 *  geometry they measure through. */
export interface ThumbDragArgs<T extends Thumb> {
  props: SliderProps<T>;
  edits: ControlEdits<readonly T[]>;
  drag: EditDrag;
  span: ReturnType<typeof useSpan>;
  scale: ReturnType<typeof useScale>;
  geometry: SliderGeometry;
}

/** A slider's two pointer gestures: one thumb dragged along the rail, and every thumb moved together. A press while
 *  another edit is open starts neither. */
export function useThumbDrags<T extends Thumb>({ props, edits, drag, span, scale, geometry }: ThumbDragArgs<T>) {
  const { thumbs, step, constraint } = props;
  const latest = useLatest(props);
  const { min, max } = span;
  const { valueToFraction, fractionToValue, valueAt, snap } = scale;
  const dragSpan = useMemo(() => dragSpanFor(span, step, constraint, scale), [span, step, constraint, scale]);
  // Finds the thumb a drag holds, for a thumb that draws itself differently while held.
  const [held, setHeld] = useState<{ locate: (whole: readonly Thumb[]) => number } | null>(null);

  // `pressed`: where a track press put the thumb, before any move.
  const beginThumbDrag = useCallback(
    (origin: Element, down: ReactPointerEvent, index: number, pressed?: number) => {
      const part = thumbPart(thumbs, index);
      const edit = edits.begin(part);
      if (!edit) return;
      const start = thumbs[index]!.value;
      const locate = thumbLocator(thumbs, index);
      setHeld({ locate });
      // A thumb pressed off its center keeps that offset, so the drag moves it from where it sits.
      const grab = pressed === undefined ? geometry.measure(down.clientX, down.clientY) : null;
      const offset = grab ? valueToFraction(start) - grab.g : 0;
      const place = (ev: PointerEvent): number | undefined => {
        const m = geometry.measure(ev.clientX, ev.clientY);
        if (!m) return undefined;
        // Back at the press is back at the start, which the step grid or a stop would round.
        if (grab && m.g === grab.g) return edit.from ?? undefined;
        const now = part.write(latest.current.thumbs, edit.now());
        const at = locate(now);
        return at < 0 ? undefined : draggedValue(now, at, valueAt(clamp(m.g + offset, 0, 1), m.length, ev.altKey), dragSpan);
      };
      // Where the pointer is released decides a drop, and the handler the latest render passed whether it is taken.
      const released = (ev: PointerEvent): null | undefined => {
        const m = geometry.measure(ev.clientX, ev.clientY);
        const { onRemoveThumb, thumbs: now } = latest.current;
        return m && m.across > DROP_OFF * m.reach && onRemoveThumb?.(locate(now)) ? null : undefined;
      };
      // Uncaptured: a custom `ThumbShape.render` may put interactive content inside the thumb, and capture would
      // retarget pointerup and kill the click on it.
      drag.start(origin, down, edit, place, {
        capture: false, released, onOver: () => setHeld(null), ...(pressed === undefined || pressed === start ? {} : { pressed }),
      });
    },
    [thumbs, edits, drag, latest, valueAt, valueToFraction, dragSpan, geometry],
  );

  const beginShiftAllDrag = useCallback(
    (origin: Element, down: ReactPointerEvent, anchorG: number) => {
      const edit = edits.begin(thumbsPart(thumbs, thumbs.map((_, i) => i)));
      if (!edit) return;
      const shift = { valueToFraction, fractionToValue, min, max, ordered: constraint === 'ordered', snap };
      drag.start(origin, down, edit, (ev) => {
        const m = geometry.measure(ev.clientX, ev.clientY);
        if (!m) return undefined;
        return m.gRaw === anchorG ? edit.from : shiftedValues(edit.from, anchorG, m.gRaw, shift);
      }, { capture: false });
    },
    [thumbs, edits, drag, min, max, snap, constraint, valueToFraction, fractionToValue, geometry],
  );

  const dragged = held ? held.locate(thumbs) : -1;
  return { beginThumbDrag, beginShiftAllDrag, dragged: dragged < 0 ? null : dragged, dragSpan };
}
