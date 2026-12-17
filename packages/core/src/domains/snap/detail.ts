/** What of a scene a gesture's view shows at its zoom, as a snap source asks it. */
import { drawnAsIn } from 'canvas/lod/drawnAs';
import type { LodDrawn } from 'canvas/lod/lodState';
import type { AnyScene } from 'core/scene/anyScene';
import type { SnapDetail } from './types';

/** {@link SnapDetail} over what the view last drew, or nothing in a host that says nothing of it. Flags and ids alone, so
 *  it serves a 3D host's session as it does a 2D one's. */
export function snapDetail({ scene, lod }: { scene?: AnyScene; lod?: () => LodDrawn | undefined }): SnapDetail {
  const drawn = lod?.();
  if (!drawn || !scene) return {};
  return {
    drawnAs: drawnAsIn(scene, drawn),
    // Never equal to the last frame's where the record cannot say.
    drawnGeneration: drawn.generation?.() ?? NaN,
  };
}
