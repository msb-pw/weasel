import { nestedRun, type NestedRun, type TimelineTrack } from '@weasel-js/animator';
import { ROUNDING_MS } from './timeScale';

/** Where a row's own times sit on the ruler: its time `t` at `origin + t * scale`. A row played backward has a `scale`
 *  below 0; none has 0. */
export interface RulerMap {
  readonly origin: number;
  readonly scale: number;
}

/** A top-level row's: its time is the ruler's. */
export const RULER_TIME: RulerMap = { origin: 0, scale: 1 };

/** Where the row's own time `t` sits on the ruler. */
export const toRuler = (map: RulerMap, t: number): number => map.origin + t * map.scale;

/** The row's own time at `ms` on the ruler. Adding 0 turns the -0 a backward row gives at its start into 0. */
export const fromRuler = (map: RulerMap, ms: number): number => (ms - map.origin) / map.scale + 0;

/** The row's own time at `ms` on the ruler, which on one of its keys' `times` is that time, not a rounding error off it. */
export const keyTimeAt = (map: RulerMap, times: readonly number[], ms: number): number =>
  times.find((t) => Math.abs(toRuler(map, t) - ms) < ROUNDING_MS) ?? fromRuler(map, ms);

/** The stretch of the ruler between two of a row's own times, low to high. */
export function rulerSpan(map: RulerMap, a: number, b: number): [number, number] {
  const [from, to] = [toRuler(map, a), toRuler(map, b)];
  return from <= to ? [from, to] : [to, from];
}

/** A stated duration as the ruler reads it: none below 0, and `NaN`, which the animator refuses, as 0 so an editor
 *  can still draw a timeline whose duration is mid-edit. */
const rulerLength = (duration: number): number => Math.max(0, duration) || 0;

/** How a nested timeline plays in its parent, its duration read as the ruler reads one. */
export const runOf = (track: TimelineTrack): NestedRun => nestedRun(track, rulerLength);

/**
 * The map of the rows inside a nested timeline, whose own row maps by `parent`, over the first pass it plays. One whose
 * clock stands still, or starts from an end it does not have, plays its keys nowhere: they are laid out at its
 * parent's speed.
 */
export function nestedMap(parent: RulerMap, track: TimelineTrack, run: NestedRun): RulerMap {
  const plays = Number.isFinite(run.from) && Number.isFinite(1 / run.speed) && run.speed !== 0 && Number.isFinite(run.speed);
  const perOwn = plays ? 1 / run.speed : 1;
  const from = Number.isFinite(run.from) ? run.from : 0;
  return { origin: toRuler(parent, track.at - from * perOwn), scale: parent.scale * perOwn };
}

/** The stretch of the ruler that first pass covers, for the rows `map` places inside it: open-ended for a timeline that
 *  ends with its last key, which a key moved later takes with it. */
export function passSpan(map: RulerMap, track: TimelineTrack, run: NestedRun): [number, number] {
  const cut = track.timeline.duration != null || track.remap !== undefined || !(run.speed > 0);
  return rulerSpan(map, Number.isFinite(run.from) ? run.from : 0, cut ? run.to : Infinity);
}

/** The ruler times a row's keys can be put at: from the row's own 0 on, in the direction it plays, short of `limit`
 *  and, for one played backward, of the ruler's start. */
export function keyReach(map: RulerMap, limit: number): { min: number; max: number } {
  const zero = map.origin;
  if (map.scale > 0) return { min: zero, max: Math.max(zero, limit) };
  const min = Math.min(0, zero);
  return { min, max: Math.max(min, Math.min(zero, limit)) };
}

/** {@link keyReach} in the own time of the row with keys at `times`. */
export function keyBounds(map: RulerMap, times: readonly number[], limit: number): [number, number] {
  const { min, max } = keyReach(map, limit);
  return [keyTimeAt(map, times, min), keyTimeAt(map, times, max)];
}
