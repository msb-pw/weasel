import type { Keyframe, Track } from '@weasel-js/animator';
import { deepEqual } from '@weasel-js/registry';
import type { EditPart } from '@weasel-js/ui-input';
import { trackAtPath } from './lanes';
import { entriesOf, pathOfEntry, pathOfTrack, putEntry, type KeySelection } from './keys';

/** What an edit changes of one key or event crossing. */
export type KeyPatch = Partial<Pick<Keyframe<unknown>, 't' | 'value' | 'easing'>>;

/** One key's part of a track list, and where it was last written. */
export interface KeyPart extends EditPart<readonly Track[], KeyPatch> {
  placed(): KeySelection;
}

/** How many tracks are in the list that the one at `path` is in. */
function siblings(tracks: readonly Track[], path: readonly number[]): number {
  if (path.length === 1) return tracks.length;
  const parent = trackAtPath(tracks, path.slice(0, -1));
  return parent?.kind === 'timeline' ? parent.timeline.tracks.length : 0;
}

/**
 * The `fields` of the key or event at `sel` in `tracks`. A write changes only those, on the list as it is then, so
 * any other edit made meanwhile, to its own track's other keys too, survives it. The part finds the track where it now
 * sits: itself, as last written, or the track now holding the key; and the key there by its own object or the one last
 * written. For an owner that copies what it is sent, it is the one at the same place while the lists around it keep
 * their lengths. Otherwise it is gone.
 */
export function keyPart(tracks: readonly Track[], sel: KeySelection, fields: readonly (keyof KeyPatch)[]): KeyPart {
  const { trackPath, keyIndex } = sel;
  const pressed = trackAtPath(tracks, trackPath);
  const key = entriesOf(pressed)?.[keyIndex];
  let at: KeySelection = sel;
  // As last written: a consumer echoing its input holds these in place of the pressed ones.
  let wrote: { track: Track; key: object } | undefined;

  /** The key in a list of copies, at its place at the start if it reads as it did there, else where it was written. */
  const copyIn = (list: readonly Track[]): KeySelection | undefined => {
    const track = trackAtPath(list, at.trackPath);
    const entries = entriesOf(track);
    if (!pressed || !key || track?.kind !== pressed.kind || track.label !== pressed.label) return undefined;
    if (entries?.length !== entriesOf(pressed)!.length || siblings(list, at.trackPath) !== siblings(tracks, trackPath)) return undefined;
    return { trackPath: at.trackPath, keyIndex: deepEqual(entries[keyIndex], key) ? keyIndex : at.keyIndex };
  };

  const find = (list: readonly Track[]): KeySelection | undefined => {
    const path = (pressed && pathOfTrack(list, pressed, trackPath)) ?? (wrote && pathOfTrack(list, wrote.track, trackPath))
      ?? (key && pathOfEntry(list, key, trackPath)) ?? (wrote && pathOfEntry(list, wrote.key, trackPath));
    const index = path ? entriesOf(trackAtPath(list, path))!.findIndex((e) => e === key || e === wrote?.key) : -1;
    return path && index !== -1 ? { trackPath: path, keyIndex: index } : copyIn(list);
  };
  const entryAt = (list: readonly Track[], where: KeySelection): Keyframe<unknown> =>
    entriesOf(trackAtPath(list, where.trackPath))![where.keyIndex] as Keyframe<unknown>;

  return {
    placed: () => at,
    read: (list) => {
      const where = find(list);
      if (!where) return undefined;
      const entry = entryAt(list, where);
      return Object.fromEntries(fields.map((f) => [f, entry[f]]));
    },
    write: (list, patch) => {
      const where = find(list);
      if (!where) return list;
      const entry = { ...entryAt(list, where), ...patch };
      // On the graph a key keeps its side of a neighbor whose time it lands on; on a lane it goes past it, but for its
      // own time, where it goes back to its place among the keys sharing it.
      const home = fields.includes('value') || entry.t === key?.t ? keyIndex : undefined;
      const { tracks: next, selection } = putEntry(list, where, entry, home);
      at = selection!;
      wrote = { track: trackAtPath(next, at.trackPath)!, key: entryAt(next, at) };
      return next;
    },
  };
}
