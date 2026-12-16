import type { RefObject } from 'react';
import type { ControlEdits } from '@weasel-js/ui-input';
import { useEditDrag } from '../../useEditDrag';
import type { SliderGeometry } from './sliderGeometry';
import { useSliderRegions } from './SliderRegion';
import { onThumbKeyDown } from './thumbKeys';
import type { SliderProps, Thumb } from './types';
import { useSliderPointer } from './useSliderPointer';
import type { SliderHold } from './useSliderHold';
import type { useScale, useSpan } from './useSpan';
import { useThumbDrags } from './useThumbDrags';

/** What a slider's input reads: its props, the span and scale, and where its track lies. */
export interface SliderInputArgs<T extends Thumb> {
  /** The slider's props, its thumbs as drawn. */
  props: SliderProps<T> & { range?: readonly [number, number] };
  edits: ControlEdits<readonly T[]>;
  hold: SliderHold;
  span: ReturnType<typeof useSpan>;
  scale: ReturnType<typeof useScale>;
  geometry: SliderGeometry;
  trackRef: RefObject<HTMLDivElement | null>;
  /** Thumb `i`'s own element, which a track press focuses. */
  thumbAt: (i: number) => HTMLElement | null;
  /** The direction values run on screen, and the one a region is laid out in. */
  keyDirection: 'ltr' | 'rtl';
  direction: 'ltr' | 'rtl';
}

/** A slider's drags, regions, presses, and keys, under its hold, each an edit from the one `edits`: while one is open the
 *  rest start nothing. */
export function useSliderInput<T extends Thumb>({ props, edits, hold, span, scale, geometry, trackRef, thumbAt, keyDirection, direction }: SliderInputArgs<T>) {
  const { thumbs, step, constraint } = props;
  const { stops, min, max } = span;
  const { valueToFraction, valueAt } = scale;
  const drag = useEditDrag();
  const drags = useThumbDrags<T>({ props, edits, drag, span, scale, geometry });
  const regions = useSliderRegions<T>({ props: hold.refuses ? { ...props, regionDrag: false } : props, edits, drag, min, max, scale, geometry, direction });
  const pointer = hold.pointer(useSliderPointer<T>({ thumbs, props, trackRef, thumbAt, geometry, valueAt, valueToFraction, edits, drags }));
  const keyDown = hold.keys(onThumbKeyDown<T>({ thumbs, stops, min, max, step, constraint, keyStep: props.keyStep, range: props.range, edits, direction: keyDirection }));
  return { dragged: drags.dragged, regions, pointer, keyDown };
}
