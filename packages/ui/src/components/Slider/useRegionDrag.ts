import type { PointerEvent as ReactPointerEvent } from 'react';
import { swallowNextClick } from '@weasel-js/routing';
import { useKitSetting } from '@weasel-js/react';
import type { SliderGeometry } from './sliderGeometry';
import type { SliderProps, Thumb } from './types';
import type { useScale } from './useSpan';
import type { ControlEdits } from '@weasel-js/ui-input';
import type { EditDrag } from '../../useEditDrag';
import { isPrimaryPress, pastDragThreshold } from '@weasel-js/gestures';
import { stopShifted } from './thumbDragValues';
import { boundedReach, pairBounds, regionLimits, regionReach, shiftedPair, type PairSpan, type RegionPair } from './regionPlace';
import { thumbsPart } from './thumbParts';

/** What a region drag reads: the thumbs, the edits and drag it runs in, the span, and the map and geometry a pointer goes through. */
export interface RegionDragArgs<T extends Thumb> {
  props: Pick<SliderProps<T>, 'thumbs' | 'constraint' | 'step'>;
  edits: ControlEdits<readonly T[]>;
  drag: EditDrag;
  min: number;
  max: number;
  scale: Pick<ReturnType<typeof useScale>, 'valueToFraction' | 'fractionToValue' | 'snap'>;
  geometry: SliderGeometry;
}

/** The press handler for region `index`: dragged, it moves the thumbs either side of it by the same track distance. An
 *  end region has a track end for one side, and does not move. A press while another edit is open starts nothing. */
export function useRegionDrag<T extends Thumb>({ props, edits, drag, min, max, scale, geometry }: RegionDragArgs<T>) {
  const { valueToFraction, fractionToValue, snap } = scale;
  const dragPx = useKitSetting('gestures.dragPx');
  return (index: number) => (e: ReactPointerEvent) => {
    if (!isPrimaryPress(e) || edits.active) return;
    const { thumbs } = props;
    if (index === 0 || index >= thumbs.length) return;
    const start = geometry.measure(e.clientX, e.clientY);
    if (!start) return;
    const edit = edits.begin(thumbsPart(thumbs, [index - 1, index]));
    if (!edit) return;
    const f = thumbs.map(t => valueToFraction(t.value));
    const limits = regionLimits(thumbs, index, f, valueToFraction, min, max, props.constraint === 'ordered' ? { step: props.step } : null);
    const pair = [index - 1, index] as const;
    const span: PairSpan = { min, max, toFraction: valueToFraction, toValue: fractionToValue };
    const bounded = thumbs[pair[0]].bounds !== undefined || thumbs[pair[1]].bounds !== undefined;
    const fPair: [number, number] = [f[pair[0]]!, f[pair[1]]!];
    const reach = regionReach(limits, fPair);
    const [lo, hi] = bounded ? boundedReach(thumbs, pair, fPair, reach, span) : reach;
    const press = { clientX: e.clientX, clientY: e.clientY };
    // Each of the two lands where a dragged thumb could, held inside the reach they share.
    // `pull`: how near a magnetic stop pulls, as a track fraction; 0 when the pointer passes stops by.
    const placed = (at: number, pull: number): number[] => {
      if (snap.strict) {
        // Each thumb inside its own limits: stops unevenly spaced move the two by different track distances.
        const fits = (vs: readonly number[]) => {
          const own = bounded ? pairBounds(thumbs, pair, vs, span) : null;
          return vs.every((v, j) => {
            const at = valueToFraction(v);
            const [blo, bhi] = own?.[j] ?? [-Infinity, Infinity];
            return at >= Math.max(limits[j]![0], blo) - 1e-9 && at <= Math.min(limits[j]![1], bhi) + 1e-9;
          });
        };
        return stopShifted(pair.map(i => thumbs[i].value), start.gRaw, at, snap.stops, valueToFraction, fits);
      }
      const region: RegionPair = {
        values: [thumbs[pair[0]].value, thumbs[pair[1]].value], f: fPair, lo, hi,
        toFraction: valueToFraction, toValue: fractionToValue,
      };
      return shiftedPair(region, at - start.gRaw, { ...snap, pull });
    };
    const region = e.currentTarget;
    let begun = false;
    const passed = (ev: PointerEvent): boolean => (begun ||= pastDragThreshold(press, ev, dragPx));
    const place = (ev: PointerEvent): number[] | undefined => {
      const m = passed(ev) ? geometry.measure(ev.clientX, ev.clientY) : null;
      return m ? placed(m.gRaw, ev.altKey ? 0 : snap.pullPx / m.length) : undefined;
    };
    // A press that became a drag is not also a click on what the region drew.
    const released = (ev: PointerEvent): undefined => { if (passed(ev)) swallowNextClick(region); };
    // No capture: a region draws content of its own, and capture would retarget pointerup and kill the click on it.
    drag.start(region, e, edit, place, { capture: false, released });
  };
}
