/** What of a scene a gesture's view shows at its zoom, as a snap source asks it. */
import type { LodDrawn } from 'canvas/lod/lodState';
import type { AnyScene } from 'core/scene/anyScene';
import type { NodeId } from 'core/scene/types';
import type { SnapDetail } from './types';

/** {@link SnapDetail} over what the view last drew, or nothing in a host that says nothing of it. Flags and ids alone, so
 *  it serves a 3D host's session as it does a 2D one's. */
export function snapDetail({ scene, lod }: { scene?: AnyScene; lod?: () => LodDrawn | undefined }): SnapDetail {
  const drawn = lod?.();
  if (!drawn || !scene) return {};
  return {
    drawnAs(id) {
      const rung = drawn.rungOf(id) ?? 'full';
      if (rung === 'none') return null;
      let parent = scene.get(id as NodeId)?.parent ?? null;
      while (parent !== null) {
        if (drawn.skips(parent)) return null;
        parent = scene.get(parent)?.parent ?? null;
      }
      return rung;
    },
    // Never equal to the last frame's where the record cannot say.
    drawnGeneration: drawn.generation?.() ?? NaN,
  };
}
