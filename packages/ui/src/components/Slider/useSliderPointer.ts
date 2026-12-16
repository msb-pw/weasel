import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, RefObject } from 'react';
import type { SliderGeometry } from './sliderGeometry';
import { draggedValue } from './thumbDragValues';
import type { SliderProps, Thumb } from './types';
import type { useThumbDrags } from './useThumbDrags';
import type { ControlEdits } from '@weasel-js/ui-input';
import { thumbPart } from './thumbParts';
import { isInControlWithin, isPrimaryPress } from '@weasel-js/gestures';

/** A thumb, picked by its role: its class composes another, so `.${s.thumb}` names two classes and matches nothing. */
const THUMB = '[role="slider"]';

/** What the presses read: the thumbs and the props that steer them, the geometry and scale that turn a pointer into a value, and the drags they hand off to. */
export interface SliderPointerArgs<T extends Thumb> {
  thumbs: readonly T[];
  props: Pick<SliderProps<T>, 'trackClick' | 'onAddThumb' | 'onRemoveThumb' | 'allowShiftAll' | 'constraint' | 'regionDrag'>;
  trackRef: RefObject<HTMLDivElement | null>;
  /** Thumb `i`'s own element: a query for `[role="slider"]` would also find a slider a region draws. */
  thumbAt: (i: number) => HTMLElement | null;
  geometry: SliderGeometry;
  valueAt: (f: number, length: number, free?: boolean) => number;
  valueToFraction: (v: number) => number;
  edits: ControlEdits<readonly T[]>;
  drags: Pick<ReturnType<typeof useThumbDrags<T>>, 'beginThumbDrag' | 'beginShiftAllDrag' | 'dragSpan'>;
}

/** The presses on a slider: a thumb, a thumb's context menu, and the bare track. */
export function useSliderPointer<T extends Thumb>(a: SliderPointerArgs<T>) {
  const { thumbs, props, trackRef, thumbAt, geometry, valueAt, valueToFraction, edits, drags } = a;
  const { constraint } = props;

  const onThumbPointerDown = (index: number) => (e: ReactPointerEvent) => {
    if (!isPrimaryPress(e) || edits.active) return;
    // preventDefault below suppresses the focus the press would otherwise
    // give the thumb, and the arrow keys are on the thumb.
    (e.currentTarget as HTMLElement).focus?.();
    e.preventDefault();
    e.stopPropagation();
    const origin = e.currentTarget as HTMLElement;
    const anchor = e.shiftKey && props.allowShiftAll ? geometry.measure(e.clientX, e.clientY) : null;
    if (anchor) drags.beginShiftAllDrag(origin, e, anchor.gRaw);
    else drags.beginThumbDrag(origin, e, index);
  };

  const onThumbContextMenu = (index: number) => (e: ReactMouseEvent) => {
    if (!props.onRemoveThumb) return;
    e.preventDefault();
    // A touch long-press opens the menu mid-drag, and the slider takes one edit at a time.
    if (edits.active || !props.onRemoveThumb(index)) return;
    edits.step(null, thumbPart(thumbs, index));
  };

  const onTrackPointerDown = (e: ReactPointerEvent<Element>) => {
    if (!isPrimaryPress(e) || edits.active) return;
    const trackClick = props.trackClick ?? (thumbs.length === 1 ? 'move-nearest' : 'none');
    const wantsMove = trackClick === 'move-nearest' && thumbs.length > 0;
    if (!props.onAddThumb && !wantsMove) return;
    // If the event originated on a thumb, the thumb's own handler ran first; this is a track click.
    if ((e.target as Element).closest(THUMB)) return;
    // A control a region (or the painted track) drew takes its own press; under `regionDrag` the whole region does.
    if (isInControlWithin(e.target, e.currentTarget)) return;
    if (props.regionDrag && (e.target as Element).closest('[data-slider-region]')) return;
    e.preventDefault();
    const track = trackRef.current;
    const m = geometry.measure(e.clientX, e.clientY);
    if (!track || !m) return;
    const v = valueAt(m.g, m.length, e.altKey);

    if (props.onAddThumb) {
      const created = props.onAddThumb(v);
      if (!created) return;
      const next = [...thumbs];
      const above = constraint === 'ordered' ? next.findIndex(t => t.value > created.value) : -1;
      next.splice(above === -1 ? next.length : above, 0, created);
      edits.step(next);
      return;
    }

    // Nearest along the track, as the eye sees it: under a log or even-spaced scale value distance says otherwise.
    const gap = (t: T) => Math.abs(valueToFraction(t.value) - m.g);
    let index = 0;
    for (let i = 1; i < thumbs.length; i++) {
      const d = gap(thumbs[i]) - gap(thumbs[index]);
      // Of stacked thumbs, the one on the press's side: under `ordered` the others can't pass it.
      if (d < 0 || (d === 0 && m.g > valueToFraction(thumbs[i].value))) index = i;
    }
    // preventDefault above suppresses the focus the press would give; the arrow keys are on the thumb.
    thumbAt(index)?.focus();
    drags.beginThumbDrag(track, e, index, draggedValue(thumbs, index, v, drags.dragSpan));
  };

  return { onThumbPointerDown, onThumbContextMenu, onTrackPointerDown };
}
