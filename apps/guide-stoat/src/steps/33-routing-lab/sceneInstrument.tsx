import type { RectPose } from '@weasel-js/core';
import { draw } from '@weasel-js/editing/presets';
import {
  defineInstrument, TrialSceneCanvas, useTrialConfigChange, useTrialScene,
  type RenderContext, type SceneTrialState,
} from '@weasel-js/labkit';
import { icon } from '../../icons.gen';
import { routingConfig, type RoutingConfig } from './config';
import { createRoutingScene, routeLinksWith, type RoutingData } from './routingScene';

type State = SceneTrialState<RoutingData, 'main', RectPose>;

// --8<-- [start:scene-body]
/** The trial's scene on a canvas. A settings write routes every link again, inside the write's own undo step. */
function SceneBody({ ctx }: { ctx: RenderContext<State, RoutingConfig> }) {
  // Called again on Reset, so a fresh scene's links take the settings the trial has then.
  const scene = useTrialScene(ctx, () => createRoutingScene(ctx.config));
  useTrialConfigChange<RoutingConfig>((config) => routeLinksWith(scene, config));
  return (
    <TrialSceneCanvas scene={scene} trial={ctx.trial} features={[draw]} defaultTools={['select']} />
  );
}
// --8<-- [end:scene-body]

/** Three boxes and two links in a weasel scene. A link derives its path from `route()`, as a link in an app would. */
export const sceneInstrument = defineInstrument<State, RoutingConfig>({
  name: 'scene',
  title: 'Scene',
  config: routingConfig,
  // `null` until the first edit: `useTrialScene` builds the scene, then keeps it here as JSON.
  initialState: () => ({ scene: null }),
  tools: { tools: [{ id: 'select', label: 'Select', icon: icon('editing:select') }] },
  render: (ctx) => <SceneBody ctx={ctx} />,
});
