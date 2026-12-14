import {
  fitViewToBounds, viewZoom, worldPoseOf, type NodeId, type Scene, type SceneCanvasApi,
} from '@weasel-js/core';
import type { StoatLayer } from '../40-export/Stoat';
import type { StoatData } from '../40-export/drawBox';

/**
 * Glides the canvas's camera to a node, fitted at the zoom the view has, or further out for a node too big to fit.
 * It aims at the node's document pose, where any move under way will land. The thunk is handed where a glide already
 * in flight is heading, so a second pick turns the camera from there, with no jump.
 */
// --8<-- [start:ease-camera-to]
export function easeCameraTo(canvas: SceneCanvasApi, scene: Scene<StoatData, StoatLayer>, id: NodeId): void {
  const bounds = worldPoseOf(scene, id, 'document');
  if (!bounds) return;
  const { width, height } = canvas.getSurfaceRect();
  canvas.animateView((base) => fitViewToBounds(bounds, { width, height }, base, { maxScale: viewZoom(base) }) ?? base);
}
// --8<-- [end:ease-camera-to]
