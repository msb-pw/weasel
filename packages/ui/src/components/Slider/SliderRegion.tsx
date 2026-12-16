import type { ReactElement, ReactNode } from 'react';
import s from './Slider.module.css';
import type { SliderProps, Thumb } from './types';
import type { SliderGeometry } from './sliderGeometry';

export interface SliderRegionProps {
  index: number;
  /** Its ends as fractions of the value span, in value order. */
  from: number;
  to: number;
  direction: 'ltr' | 'rtl';
  children: ReactNode;
}

const pct = (f: number) => `${f * 100}%`;

/** One stretch of a straight track between neighboring thumbs, holding whatever `renderRegion` drew for it. */
export function SliderRegion({ index, from, to, direction, children }: SliderRegionProps): ReactElement {
  const [left, right] = direction === 'rtl' ? [1 - to, from] : [from, 1 - to];
  return (
    <div className={s.region} data-slider-region={index} style={{ left: pct(left), right: pct(right) }}>
      {children}
    </div>
  );
}

/** What draws a slider's regions: its props and span, the map from a value to its place, and the geometry it lies along. */
export interface SliderRegionsArgs<T extends Thumb> {
  props: Pick<SliderProps<T>, 'thumbs' | 'renderRegion'>;
  min: number;
  max: number;
  valueToFraction: (v: number) => number;
  geometry: SliderGeometry;
  direction: 'ltr' | 'rtl';
}

/** `at(i)`: the region before thumb `i`, or after the last for `i === thumbs.length`; null where the slider draws none. */
export function useSliderRegions<T extends Thumb>(args: SliderRegionsArgs<T>): { at: (i: number) => ReactNode } {
  const { props, min, max, valueToFraction, geometry, direction } = args;
  const at = (i: number): ReactNode => {
    // Only a straight track draws regions: a stretch of a curve has no box to fill.
    if (!props.renderRegion || geometry.curved) return null;
    const { thumbs } = props;
    const from = i === 0 ? min : thumbs[i - 1].value;
    const to = i === thumbs.length ? max : thumbs[i].value;
    return (
      <SliderRegion key={`region-${i}`} index={i} from={valueToFraction(from)} to={valueToFraction(to)} direction={direction}>
        {props.renderRegion({ index: i, from, to })}
      </SliderRegion>
    );
  };
  return { at };
}
