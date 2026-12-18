import { useMemo, useRef, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { sampleGradientStops, type GradStop, type GradientPaint, type Paint } from '@weasel-js/paint';
import { Slider } from '../Slider';
import { POSITION_FORMAT, StopEditor } from './StopEditor';
import { stopOrder, useStopSelection } from './useStopSelection';
import s from './GradientStops.module.css';
import { useFieldLocale } from '../../useFieldLocale';
import { useControlEdits } from '../../useControlEdits';
import { pressedRangeIn } from '../InlineRange/pressedRanges';
import { useFocusAfterCommit } from './useFocusAfterCommit';
import { stopTrack } from './stopTrack';
import { stopPart } from './stopParts';
import { useTrackEdit, type StopThumb } from './useTrackEdit';

/** Fewer than two stops is not a gradient any renderer can ramp between. */
const MIN_STOPS = 2;

const HANDLE = '[role="slider"]';

/** A handle's face: the stop's own color over the checker, so a translucent stop reads as one. */
function StopFace({ color, selected, dragged }: { color: string; selected: boolean; dragged: boolean }): ReactElement {
  return (
    <span
      className={s.stop}
      data-stop=""
      data-selected={selected ? '' : undefined}
      data-dragged={dragged ? '' : undefined}
      style={{ '--stop': color } as CSSProperties}
    />
  );
}

/** One handle per stop, in `stops`' order, each named by its place along the gradient. */
function stopThumbs(stops: readonly GradStop[], order: number[], selected: number, position: Intl.NumberFormat): StopThumb[] {
  return stops.map((stop, index) => ({
    value: stop.offset,
    stop: index,
    color: stop.color,
    label: String(order.indexOf(index) + 1),
    valueText: position.format(stop.offset),
    shape: { render: ({ active }) => <StopFace color={stop.color} selected={index === selected} dragged={active} /> },
  }));
}

/** Props for {@link GradientStops}. */
export interface GradientStopsProps {
  value: GradientPaint;
  /** Drawn under the stop editor: the blend-space switch, when the editor shows one. */
  spaceBar: ReactNode;
  selectedStop?: number;
  onSelectionChange?: (index: number) => void;
  /** The editor around this is inert, so nothing here can be removed. */
  disabled?: boolean;
  /** A read-only scope holds the editor: the stops' own controls refuse their edits, and nothing is removed. */
  readOnly?: boolean;
  onInput?: (next: Paint) => void;
  onChange: (next: Paint) => void;
  onCancel?: () => void;
}

/**
 * The stops of a linear, radial or conic gradient: a track carrying one handle
 * per stop, and under it the editor for the one selected stop. A handle is
 * selected by taking focus, which a press on it gives it.
 */
export function GradientStops(props: GradientStopsProps): ReactElement {
  const { spaceBar } = props;
  const { shown: value, edits } = useControlEdits<GradientPaint>(props.value, {
    onInput: props.onInput,
    onChange: (next) => {
      focusNext.committing(next.stops);
      props.onChange(next);
    },
    onCancel: props.onCancel,
  }, { refuses: props.disabled || props.readOnly });
  const stops = value.stops;
  const space = value.interpolate ?? 'rgb';
  const order = stopOrder(stops);
  const locale = useFieldLocale();
  const position = useMemo(() => new Intl.NumberFormat(locale, POSITION_FORMAT), [locale]);
  const { selected, select, afterRemoval } = useStopSelection(stops, props.selectedStop, props.onSelectionChange);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const handleEls = (): HTMLElement[] => Array.from(trackRef.current?.querySelectorAll<HTMLElement>(HANDLE) ?? []);
  // Set while a landing focuses its handle: the selection it reports is already sent.
  const landing = useRef(false);
  const focusNext = useFocusAfterCommit(stops, rootRef, (index, how) => {
    select(index, how.report);
    if (!how.focus) return;
    landing.current = true;
    try { handleEls()[index]?.focus(); } finally { landing.current = false; }
  });

  // A press on the track or on the opacity has the gradient from the moment it lands, before its drag has moved anything.
  // A typed position is left out: the press that takes its focus is what commits it.
  const pressed = (): Element | null => pressedRangeIn(rootRef.current);
  const onTrack = (range: Element): boolean => trackRef.current?.contains(range) ?? false;
  const track = useTrackEdit(edits, stops, () => {
    const range = pressed();
    return range !== null && !onTrack(range);
  });
  const color = edits.nested<string | null>('color', () => {
    const range = pressed();
    return range !== null && onTrack(range) ? null : edits.begin(stopPart(stops, selected, 'color'));
  });

  const removable = !props.disabled && !props.readOnly && stops.length > MIN_STOPS;
  // Handles are keyed by index, so focus left on the track would stay on whatever stop shifts into its place.
  const removed = (index: number, refocus: boolean): void => {
    const { next, lost } = afterRemoval(index);
    const track = trackRef.current;
    const focus = refocus || (track?.contains((track.getRootNode() as Document | ShadowRoot).activeElement) ?? false);
    focusNext.request(next, stops.length - 1, { focus, report: lost });
  };
  const remove = (index: number, refocus: boolean): void => {
    if (!removable || edits.active || pressed()) return;
    removed(index, refocus);
    edits.step(null, stopPart(stops, index, 'offset'));
  };

  const thumbs = stopThumbs(stops, order, selected, position);

  return (
    <div ref={rootRef} className={s.stops}>
      <div
        ref={trackRef}
        onFocus={(e) => {
          if (landing.current) return;
          const index = handleEls().indexOf(e.target as HTMLElement);
          if (index >= 0) select(index);
        }}
        onKeyDown={(e) => {
          if (e.key !== 'Delete' && e.key !== 'Backspace') return;
          const index = handleEls().indexOf(e.target as HTMLElement);
          if (index < 0) return;
          e.preventDefault();
          remove(index, true);
        }}
      >
        <Slider<StopThumb>
          className={s.track}
          min={0}
          max={1}
          step={0.005}
          constraint="free"
          thumbs={thumbs}
          aria-label="Gradient stop"
          readoutPlacement="none"
          onInput={track.onInput}
          onChange={track.onChange}
          onCancel={() => {
            focusNext.drop();
            track.onCancel();
          }}
          onAddThumb={(at) => {
            if (edits.active || pressed()) return null;
            focusNext.request(stops.length, stops.length + 1, { focus: true, report: false });
            return { value: at, stop: -1, color: sampleGradientStops(stops, at, space) };
          }}
          onRemoveThumb={(index) => {
            if (!removable) return false;
            removed(index, false);
            return true;
          }}
          renderTrack={stopTrack(stops, space)}
        />
      </div>

      {/* Keyed by the stop, so a selection change mid-edit unmounts the field, canceling its edit on the stop it began on. */}
      {stops.length > 0 && <StopEditor
        key={selected}
        stop={stops[selected]}
        place={order.indexOf(selected) + 1}
        count={stops.length}
        removable={removable}
        onColorInput={color.onInput}
        onColorChange={color.onChange}
        onColorCancel={color.onCancel}
        onOffsetChange={(offset) => edits.step<number | null>(offset, stopPart(stops, selected, 'offset'))}
        // The button goes inert at the last two stops and would drop focus on the page.
        onRemove={() => remove(selected, stops.length - 1 <= MIN_STOPS)}
      />}

      {spaceBar}
    </div>
  );
}
