import { useMemo, useRef, type CSSProperties, type ReactElement, type ReactNode } from 'react';
import { sampleGradientStops, type GradStop, type GradientPaint, type Paint } from '@weasel-js/paint';
import { Slider, type Thumb } from '../Slider';
import { POSITION_FORMAT, StopEditor } from './StopEditor';
import { stopOrder, useStopSelection } from './useStopSelection';
import s from './GradientStops.module.css';
import { useFieldLocale } from '../../useFieldLocale';
import { useControlEdits } from '../../useControlEdits';
import { useFocusAfterCommit } from './useFocusAfterCommit';
import { stopTrack } from './stopTrack';
import { STOPS, stopPart } from './stopParts';

/** Fewer than two stops is not a gradient any renderer can ramp between. */
const MIN_STOPS = 2;

const HANDLE = '[role="slider"]';

/** A stop's thumb. `stop` is its index in the list, or -1 for one being added. */
type StopThumb = Thumb & { color: string; stop: number };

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

  // The slider sends whole lists. Each of its edits is of one stop, told by what its first input moved or left out, so
  // the rest of the paint stays the caller's.
  const held = useRef<number | null>(null);
  const track = edits.nested('track', () => edits.begin(stopPart(stops, held.current!, 'offset')));
  const fromTrack = (next: StopThumb[], send: (offset: number | null) => void): void => {
    const gone = next.length < stops.length;
    const at = stops.findIndex((stop, i) => {
      const thumb = next.find((t) => t.stop === i);
      return thumb ? !gone && thumb.value !== stop.offset : gone;
    });
    if (at >= 0) held.current ??= at;
    if (held.current !== null) send(next.find((t) => t.stop === held.current)?.value ?? null);
  };
  const color = edits.nested<string | null>('color', () => edits.begin(stopPart(stops, selected, 'color')));

  const removable = !props.disabled && !props.readOnly && stops.length > MIN_STOPS;
  // Handles are keyed by index, so focus left on the track would stay on whatever stop shifts into its place.
  const removed = (index: number, refocus: boolean): void => {
    const { next, lost } = afterRemoval(index);
    const track = trackRef.current;
    const focus = refocus || (track?.contains((track.getRootNode() as Document | ShadowRoot).activeElement) ?? false);
    focusNext.request(next, stops.length - 1, { focus, report: lost });
  };
  const remove = (index: number, refocus: boolean): void => {
    if (!removable || edits.active) return;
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
          onInput={(next) => { if (next.length <= stops.length) fromTrack(next, track.onInput); }}
          onChange={(next) => {
            if (next.length > stops.length) edits.step(next.map((t) => ({ offset: t.value, color: t.color })), STOPS);
            else fromTrack(next, track.onChange);
            held.current = null;
          }}
          onCancel={() => {
            held.current = null;
            focusNext.drop();
            track.onCancel();
          }}
          onAddThumb={(at) => {
            if (edits.active) return null;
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
