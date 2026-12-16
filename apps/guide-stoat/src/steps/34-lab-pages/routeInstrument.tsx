import { defineInstrument, TrialTransport } from '@weasel-js/labkit';
import { BoxHandles } from './BoxHandles';
import { ROUTE_BOXES, routingConfig, type RoutingConfig } from './config';
import { LAYER_ROWS, ROUTE_LAYERS, type RouteState } from './layers';
import { RouteLength } from './RouteLength';
import { ROUTE_MARKS, RoutePicture } from './routeMarks';

/** Two boxes and the route between them, drawn as layers the trial can hide and reorder, with a marker the
 *  trial's clock runs along the route, and marks a reader pins to the picture. */
export const routeInstrument = defineInstrument<RouteState, RoutingConfig>({
  name: 'route',
  title: 'Route',
  config: routingConfig,
  initialState: () => ROUTE_BOXES,
  // At zoom 1 with no pan, a world unit is a CSS pixel from the canvas's top-left corner.
  canvas: { layers: ROUTE_LAYERS, initialView: { zoom: 1, pan: { x: 0, y: 0 } } },
  layers: { ids: LAYER_ROWS },
  // On unless `false`: a snapshot of state and config on every change, the last 50 kept.
  undo: {},
  // A pass every two and a half seconds, looping, playing from the start.
  clock: { duration: 2500, loop: true, rate: 1 },
  // --8<-- [start:trial-transport]
  chrome: [
    // A trial draws no play controls of its own outside a presentation.
    { id: 'transport', region: 'status', render: () => <TrialTransport /> },
    { id: 'length', region: 'status', end: true, render: () => <RouteLength /> },
  ],
  // --8<-- [end:trial-transport]
  // --8<-- [start:route-picture]
  annotations: ROUTE_MARKS,
  render: (ctx) => (
    <>
      <RoutePicture trialId={ctx.trial.id} />
      <BoxHandles ctx={ctx} />
    </>
  ),
  // --8<-- [end:route-picture]
});
