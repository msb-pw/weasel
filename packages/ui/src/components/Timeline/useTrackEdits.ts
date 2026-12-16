import { useLayoutEffect, useRef } from 'react';
import type { Track } from '@weasel-js/animator';
import type { Edit, EditCallbacks } from '@weasel-js/ui-input';
import { useControlEdits } from '../../useControlEdits';
import { useEditDrag, type EditDrag } from '../../useEditDrag';
import { insertKey, type KeyEdit, type KeySeed, type KeySelection } from './keys';
import { keyPart, type KeyPatch } from './keyPart';

/** What a lane answers of a drag it starts. */
export interface LaneDrag {
  /** Asked after each render: false once the lane no longer draws what is dragged, which cancels the drag. */
  live(): boolean;
  /** The edit changed something and has been committed. */
  landed(): void;
}

/** One lane's edits of its track's keys. The timeline has one edit at a time, over all its lanes. */
export interface LaneEdits {
  /** Whether a key is held anywhere on the timeline, from the press on. */
  readonly active: boolean;
  /** Follows the pointer of a key's drag. The timeline's, so a lane leaving does not end it with the tracks as they
   *  were before that render. */
  readonly drag: EditDrag;
  /** Opens a drag's edit of `fields` of key `keyIndex`, or null where the timeline takes none. */
  begin(keyIndex: number, fields: readonly (keyof KeyPatch)[], drag: LaneDrag): Edit<KeyPatch> | null;
  /** A key step: an edit at once. */
  step(keyIndex: number, patch: KeyPatch, landed: () => void): void;
  insert(atMs: number): void;
}

/** What the timeline does as its edits are reported. */
export interface TrackEditHost extends EditCallbacks<Track[]> {
  refuses: boolean;
  seed?: KeySeed;
  /** Each list, as it goes out. */
  send(next: readonly Track[]): void;
  /** A drag's preview with where it left its key, or `null` once it is over. */
  preview(r: KeyEdit | null): void;
  selectKey(sel: KeySelection | null, after: readonly Track[]): void;
}

/** Whether what calls it is mounted with `on` set, read live, for {@link LaneDrag.live}. */
export function useDrawn(on: boolean) {
  const drawn = useRef(false);
  useLayoutEffect(() => {
    drawn.current = on;
    return () => { drawn.current = false; };
  }, [on]);
  return drawn;
}

/** What the edit in flight is of, beside its part. */
interface Opened extends Partial<LaneDrag> {
  /** The key to select once it commits. Unset, the selection stays. */
  selects?: () => KeySelection | null;
}

/**
 * A timeline's edits, one at a time, over its whole track list: `lane` for the keys on one, and `apply` for a list
 * changed elsewhere, selecting `selection` with it when given.
 */
export function useTrackEdits(tracks: readonly Track[], host: TrackEditHost) {
  const opened = useRef<Opened>({});
  const { onInput, onChange, onCancel, send, preview, selectKey } = host;
  const { edits } = useControlEdits<readonly Track[]>(tracks, {
    onInput: onInput && ((list) => {
      const next = list as Track[];
      const { selects } = opened.current;
      send(next);
      preview(selects ? { tracks: next, selection: selects() } : null);
      onInput(next);
    }),
    onChange: (list) => {
      const next = list as Track[];
      const { selects, landed } = opened.current;
      landed?.();
      send(next);
      onChange?.(next);
      if (selects) selectKey(selects(), next);
      else preview(null);
    },
    onCancel: () => {
      preview(null);
      onCancel?.();
    },
  }, { refuses: host.refuses });
  // Ahead of the pointer's own effect, which takes the rest of the drag with an edit that has ended.
  useLayoutEffect(() => {
    if (edits.active && opened.current.live?.() === false) edits.end();
  });
  const drag = useEditDrag();

  const partOf = (sel: KeySelection, fields: readonly (keyof KeyPatch)[]) => {
    const part = keyPart(tracks, sel, fields);
    // An easing is the segment's, whose selection it leaves alone.
    return { part, selects: fields.includes('t') ? part.placed : undefined };
  };
  const apply = (next: Track[], selection?: KeySelection | null): void => {
    if (edits.active) return;
    opened.current = { selects: selection === undefined ? undefined : () => selection };
    edits.step(next);
  };
  const lane = (trackPath: readonly number[]): LaneEdits => ({
    get active() { return edits.active; },
    drag,
    begin: (keyIndex, fields, own) => {
      if (edits.active) return null;
      const { part, selects } = partOf({ trackPath, keyIndex }, fields);
      opened.current = { ...own, selects };
      return edits.begin(part);
    },
    step: (keyIndex, patch, landed) => {
      if (edits.active) return;
      const { part, selects } = partOf({ trackPath, keyIndex }, Object.keys(patch) as (keyof KeyPatch)[]);
      opened.current = { landed, selects };
      edits.step(patch, part);
    },
    insert: (atMs) => {
      const r = insertKey(tracks, trackPath, atMs, host.seed);
      if (r.selection) apply(r.tracks, r.selection);
    },
  });
  return { editing: () => edits.active, lane, apply };
}
