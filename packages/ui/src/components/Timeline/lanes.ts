import type { EventTrack, SampledTrack, Track } from '@weasel-js/animator';
import { nestedMap, passSpan, RULER_TIME, rulerSpan, runOf, toRuler, type RulerMap } from './rulerMap';

export interface LaneRow {
  /** The dotted index path, unique among the rows. */
  key: string;
  /** What the row folds by: each timeline's label down to it, or its kind for one with none, told apart from siblings
   *  of its kind sharing that by an ordinal. A track the last build saw keeps its fold, one put in the place of a track now
   *  gone takes that track's, and any other takes the first that no sibling keeps, so a track inserted or removed
   *  beside it from outside, or an edit of its own, leaves it open or shut. With `kind`, it tells a row from the rest. */
  fold: string;
  /** Index path into the track tree, outermost first. */
  path: number[];
  track: Track;
  label: string;
  /** Nesting depth; 0 for a top-level track. */
  depth: number;
  /** Where the row's own times sit on the ruler, through every timeline around it: their `at`, `rate`, and `remap`,
   *  over the first pass of each. */
  map: RulerMap;
  /** Where, on the ruler, the timelines around this row start playing it: the latest of their starts and windows' in
   *  points, `-Infinity` at the top level. A key before it plays in no pass drawn. */
  start: number;
  /** Where, on the ruler, the timelines around this row stop playing it: the soonest end of their first passes and
   *  windows' out points. `Infinity` when none is cut: one with neither a duration nor a remap ends with its last key.
   *  A key past it plays in no pass drawn. */
  end: number;
  kind: Track['kind'];
  /** True only for a sampled track whose every key value is a number — the
   *  sole case where a value axis has an honest meaning. */
  numeric: boolean;
}

function isNumeric(track: Track): boolean {
  if (track.kind !== 'sampled') return false;
  const keys = (track as SampledTrack<unknown>).keys;
  return keys.length > 0 && keys.every((k) => typeof k.value === 'number');
}

/** Flatten the track tree to rows, descending only into expanded nested
 *  timelines. `expanded` holds the `fold` of each open nested row; `prior` is the last build's {@link foldsOf}. */
export function buildLanes(
  tracks: readonly Track[],
  expanded: ReadonlySet<string>,
  prior?: Folds,
): LaneRow[] {
  const out: LaneRow[] = [];
  const walk = (list: readonly Track[], path: number[], parent: string, depth: number, map: RulerMap, start: number, end: number): void => {
    const folds = foldsIn(list, path, depth > 0 ? `${parent}/` : '', prior);
    list.forEach((track, i) => {
      const nextPath = [...path, i];
      const fold = folds[i]!;
      out.push({
        key: nextPath.join('.'),
        fold,
        path: nextPath,
        track,
        label: track.label ?? `${track.kind} ${i}`,
        depth,
        map,
        start,
        end,
        kind: track.kind,
        numeric: isNumeric(track),
      });
      if (track.kind === 'timeline' && expanded.has(fold)) {
        const run = runOf(track);
        const inner = nestedMap(map, track, run);
        const [from, to] = passSpan(inner, track, run);
        // A window is in the parent's time.
        const [shown, hidden] = rulerSpan(map, ...(track.window ?? [-Infinity, Infinity]));
        walk(track.timeline.tracks, nextPath, fold, depth + 1, inner, Math.max(start, shown, from), Math.min(end, hidden, to));
      }
    });
  };
  walk(tracks, [], '', 0, RULER_TIME, -Infinity, Infinity);
  return out;
}

/** The folds a build gave: by track, and by {@link LaneRow.key} with the track that had it. */
export interface Folds {
  of: WeakMap<Track, string>;
  at: ReadonlyMap<string, { track: Track; fold: string }>;
}

/** Each row's fold, for the next {@link buildLanes}. */
export const foldsOf = (rows: readonly LaneRow[]): Folds => ({
  of: new WeakMap(rows.map((r) => [r.track, r.fold])),
  at: new Map(rows.map((r) => [r.key, r])),
});

/** The folds of the siblings at `path` under `prefix`: a track `prior` saw keeps its fold, one standing where `prior` had
 *  a track now gone takes that one's, as an edit puts a new object in a track's place, and the rest take, in order, the
 *  first of their name's folds that no sibling of their kind holds. */
function foldsIn(list: readonly Track[], path: readonly number[], prefix: string, prior?: Folds): string[] {
  const taken = new Set<string>();
  const here = new Set(list);
  const take = (track: Track, was: string | undefined): string | undefined => {
    if (was === undefined || !isFoldOf(was, prefix + foldName(track)) || taken.has(`${track.kind}:${was}`)) return undefined;
    taken.add(`${track.kind}:${was}`);
    return was;
  };
  const seen = list.map((track) => take(track, prior?.of.get(track)));
  const kept = list.map((track, i) => {
    if (seen[i] !== undefined) return seen[i];
    const was = prior?.at.get([...path, i].join('.'));
    return was && !here.has(was.track) ? take(track, was.fold) : undefined;
  });
  return list.map((track, i) => {
    if (kept[i] !== undefined) return kept[i];
    const base = prefix + foldName(track);
    let fold = base;
    for (let n = 1; taken.has(`${track.kind}:${fold}`); n++) fold = `${base}#${n}`;
    taken.add(`${track.kind}:${fold}`);
    return fold;
  });
}

/** Whether `fold` is `base` or `base` with an ordinal. */
const isFoldOf = (fold: string, base: string): boolean =>
  fold === base || (fold.startsWith(`${base}#`) && /^\d+$/.test(fold.slice(base.length + 1)));

/** A track's part of a fold, its label or else its kind, with the characters a fold joins by escaped. */
const foldName = (track: Track): string => (track.label === undefined ? `(${track.kind})` : track.label.replace(/[\\/#(]/g, '\\$&'));

/** The times of a row's keys or event crossings, in its own time; none for a nested timeline's row. */
export function rowTimes(row: LaneRow): number[] {
  if (row.kind === 'sampled') return (row.track as SampledTrack<unknown>).keys.map((k) => k.t);
  if (row.kind === 'event') return (row.track as EventTrack).events.map((e) => e.t);
  return [];
}

/** The track at an index path, or `undefined` when the path leaves the tree. */
export function trackAtPath(tracks: readonly Track[], path: readonly number[]): Track | undefined {
  let list: readonly Track[] = tracks;
  let found: Track | undefined;
  for (const i of path) {
    found = list[i];
    if (!found) return undefined;
    list = found.kind === 'timeline' ? found.timeline.tracks : [];
  }
  return found;
}

/** A nested timeline's run on the ruler, every pass of it, cut to its window and to where the timelines around its
 *  `row` play it. */
export function nestedSpan(row: LaneRow): [number, number] | null {
  const { track, map } = row;
  if (track.kind !== 'timeline') return null;
  const [from, to] = rulerSpan(map, track.at, track.at + runOf(track).length);
  const [shown, hidden] = rulerSpan(map, ...(track.window ?? [-Infinity, Infinity]));
  return [Math.max(from, shown, row.start), Math.min(to, hidden, row.end)];
}

/** The least a ruler spans for an animation with no end, in ms. */
const UNBOUNDED_FLOOR_MS = 1000;

/** How far the ruler reaches for an animation `duration` long: its duration, or for one with no finite end, its last key
 *  or event time on the ruler, each nested timeline's start and rate applied, and no less than a second. */
export function rulerExtent(tracks: readonly Track[], duration: number): number {
  if (Number.isFinite(duration)) return duration;
  const last = (list: readonly Track[], map: RulerMap): number => {
    let most = 0;
    for (const track of list) {
      if (track.kind === 'timeline') most = Math.max(most, last(track.timeline.tracks, nestedMap(map, track, runOf(track))));
      else {
        for (const { t } of track.kind === 'sampled' ? track.keys : track.events) {
          const at = toRuler(map, t);
          if (Number.isFinite(at)) most = Math.max(most, at);
        }
      }
    }
    return most;
  };
  return Math.max(UNBOUNDED_FLOOR_MS, last(tracks, RULER_TIME));
}
