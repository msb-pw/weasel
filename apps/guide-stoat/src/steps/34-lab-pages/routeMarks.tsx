import { as2DView, DEFAULT_VIEW, type AnnotationsCapability, type CaptureSource } from '@weasel-js/labkit';
import { createRef, type RefObject } from 'react';
import type { RoutingConfig } from './config';
import { GROUND_INK, ROUTE_LAYERS, type RouteState } from './layers';

/** The world box a mark's position is a fraction of: both boxes where they open, with room around them. */
export const PICTURE = { width: 460, height: 340 };
/** Pixels per world unit in the picture an export draws its marks over. */
const BASE_SCALE = 2;

/** What a mark on a route may say. A mark takes its status's color. */
const STATUSES = [
  { id: 'good', label: 'Good', color: '#5bd68a' },
  { id: 'kink', label: 'Kink', color: '#ff5d73' },
  { id: 'overlap', label: 'Overlap', color: '#c58aff' },
];

/** Each trial's picture element. `targets` is handed a trial rather than called inside one, so the element is found
 *  by the trial's id. Kept for the page's life: a lab opens a handful of trials. */
const pictures = new Map<string, RefObject<HTMLDivElement | null>>();
function pictureOf(trialId: string): RefObject<HTMLDivElement | null> {
  let ref = pictures.get(trialId);
  if (!ref) {
    ref = createRef<HTMLDivElement>();
    pictures.set(trialId, ref);
  }
  return ref;
}

// --8<-- [start:route-picture]
/** The element marks are drawn over: it fills the trial's canvas, under the box handles, and takes no press. */
export function RoutePicture({ trialId }: { trialId: string }) {
  return <div ref={pictureOf(trialId)} className="routing-picture" />;
}
// --8<-- [end:route-picture]

// --8<-- [start:picture-canvas]
/** The picture an export draws marks over: the route's layers drawn again over the world box, on the canvas's
 *  ground. The trial's own canvases hold the camera's view, which is not that box. The marker, which moves, is left
 *  out. */
function pictureCanvas(state: RouteState, config: RoutingConfig): CaptureSource {
  const canvas = document.createElement('canvas');
  canvas.width = PICTURE.width * BASE_SCALE;
  canvas.height = PICTURE.height * BASE_SCALE;
  const g = canvas.getContext('2d');
  if (g) {
    g.scale(BASE_SCALE, BASE_SCALE);
    g.fillStyle = GROUND_INK;
    g.fillRect(0, 0, PICTURE.width, PICTURE.height);
    for (const layer of ROUTE_LAYERS) {
      if (!layer.timed) layer.draw(g, { state, config, zoom: 1, elapsed: 0, pass: 0, phase: 0 });
    }
  }
  return { kind: 'canvas', canvas };
}
// --8<-- [end:picture-canvas]

// --8<-- [start:route-marks]
/** One target, the route's picture, whose marks follow the trial's camera. A mark goes stale when a box or a lever
 *  that moves the route changes; the corner radius only rounds the turns, which stay where they were, so it is left
 *  out. */
export const ROUTE_MARKS: AnnotationsCapability<RouteState, RoutingConfig> = {
  meaning: { statuses: STATUSES },
  targets: (state, config, trial) => [
    {
      id: 'route',
      ref: pictureOf(trial.id),
      content: PICTURE,
      view: as2DView(trial.view) ?? DEFAULT_VIEW,
      positionDependsOn: ['style', 'side', 'stub', 'tension'],
      positionValues: { from: state.from, to: state.to },
      base: () => pictureCanvas(state, config),
    },
  ],
};
// --8<-- [end:route-marks]
