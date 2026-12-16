import type { ResizeAnchor } from '@weasel-js/routing';
import type { Bounds } from 'core/viewport/fitViewToBounds';
import type { ActionDeps } from '@weasel-js/routing';
import { translatePoseViaDescriptor, type TranslateLead } from 'core/geometry/poseDescriptor';
import { poseDescriptorOf } from '../poseDescriptorDep';

/**
 * A transform the selection underwent, kept relative so it can be applied to
 * whatever is selected next.
 *
 * - `translate`: a world offset, and the world pose change the move made its
 *   lead node, which a repeat moves its own lead by: a host whose descriptor
 *   resolves `(dx, dy)` from where a pose sits, as a 3D one does, cannot
 *   repeat the move from the offset alone.
 * - `rotate`: radians about the selection's center, or about each node's own
 *   center (`pivot: 'each'`).
 * - `scale`: the box the selection was resized to, in units of the box it
 *   started as (`{ x: 0, y: 0, width: 1, height: 1 }` is no change), the
 *   anchor the resize held fixed, and `aspect: true` when it held the aspect
 *   (Shift), so a minimum the repeat meets grows both axes together.
 * - `duplicate`: copy the selection, offset by the world offset `(dx, dy)`, and
 *   select the copies. `lead` is the world pose change from the first node to
 *   its copy, which a repeat offsets its own copies by, as a translate's does.
 *
 * Offsets are world, so a repeat inside a turned group steps the way the drag
 * or nudge it repeats did on screen.
 */
export type RepeatableTransform =
  | { readonly kind: 'translate'; readonly dx: number; readonly dy: number; readonly lead?: TranslateLead<unknown> }
  | { readonly kind: 'rotate'; readonly angle: number; readonly pivot: 'union' | 'each' }
  | { readonly kind: 'scale'; readonly to: Bounds; readonly anchor: ResizeAnchor; readonly aspect?: boolean }
  | { readonly kind: 'duplicate'; readonly dx: number; readonly dy: number; readonly lead?: TranslateLead<unknown> };

type Duplicate = Extract<RepeatableTransform, { kind: 'duplicate' }>;
type Translate = Extract<RepeatableTransform, { kind: 'translate' }>;

interface Entry {
  readonly transform: RepeatableTransform;
  /** The ids selected once it landed. */
  readonly subject: readonly string[];
}

const LAST = new WeakMap<object, Entry>();

function sameMembers(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const set = new Set(a);
  return b.every((id) => set.has(id));
}

/**
 * The last transform recorded against `scene`, which `transformAgain` repeats.
 */
export function lastTransform(scene: object): RepeatableTransform | undefined {
  return LAST.get(scene)?.transform;
}

/** `made` with its copies then moved by `moved`: one duplicate that lands them there at once. */
function followedBy(made: Duplicate, moved: Translate, deps: Pick<ActionDeps, 'poseDescriptor'> | undefined): Duplicate {
  const dx = made.dx + moved.dx;
  const dy = made.dy + moved.dy;
  if (made.lead === undefined || deps === undefined) return { kind: 'duplicate', dx, dy };
  // The move may have been led by another of the copies, so the first one's pose is moved by that lead's change.
  const to = translatePoseViaDescriptor(made.lead.to, moved.dx, moved.dy, poseDescriptorOf(deps.poseDescriptor), moved.lead);
  return { kind: 'duplicate', dx, dy, lead: { from: made.lead.from, to } };
}

/**
 * Remember `transform` as the last one `scene` underwent, `subject` being the
 * ids selected once it landed. A translate of exactly the copies a
 * `duplicate` just made folds into it, so the copies' offset from their
 * sources is what repeats: duplicate, drag the copy, and each repeat steps
 * one more copy along. `deps` is where the fold finds the `poseDescriptor` that
 * adds their leads; without it the folded duplicate keeps only its offset.
 */
export function recordTransform(
  scene: object,
  transform: RepeatableTransform,
  subject: readonly string[],
  deps?: Pick<ActionDeps, 'poseDescriptor'>,
): void {
  const prev = LAST.get(scene);
  if (
    transform.kind === 'translate'
    && prev?.transform.kind === 'duplicate'
    && sameMembers(prev.subject, subject)
  ) {
    LAST.set(scene, { transform: followedBy(prev.transform, transform, deps), subject: [...subject] });
    return;
  }
  LAST.set(scene, { transform, subject: [...subject] });
}

/** Drop what `scene` remembers, so `transformAgain` has nothing to repeat. */
export function forgetTransform(scene: object): void {
  LAST.delete(scene);
}
