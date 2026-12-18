import type { AnnotationsCapability } from '@weasel-js/labkit';
import type { RoutingConfig } from './config';
import { GROUND_INK, type RouteState } from './layers';

/** The part of the world marks are placed in and an export shows: both boxes where they open, with room around them. */
const PICTURE = { x: 0, y: 0, width: 460, height: 340 };

/** What a mark on a route may say. A mark takes its status's color. */
const STATUSES = [
  { id: 'good', label: 'Good', color: '#5bd68a' },
  { id: 'kink', label: 'Kink', color: '#ff5d73' },
  { id: 'overlap', label: 'Overlap', color: '#c58aff' },
];

// --8<-- [start:route-marks]
/** One target, the instrument's own canvas. A mark goes stale when a box or a lever that moves the route changes; the
 *  corner radius only rounds the turns, which stay where they were, so it is left out. */
export const ROUTE_MARKS: AnnotationsCapability<RouteState, RoutingConfig> = {
  meaning: { statuses: STATUSES },
  targets: (state) => [
    {
      id: 'route',
      canvas: PICTURE,
      ground: GROUND_INK,
      positionDependsOn: ['style', 'side', 'stub', 'tension'],
      positionValues: { from: state.from, to: state.to },
    },
  ],
};
// --8<-- [end:route-marks]
