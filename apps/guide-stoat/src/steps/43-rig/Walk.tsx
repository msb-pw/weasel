import { useState } from 'react';
import { useAnimator } from '@weasel-js/animator/react';
import { SceneCanvas, WeaselProvider, useRig } from '@weasel-js/core';
import { ThemeProvider } from '@weasel-js/theme/react';
import { ResizeHandle } from '@weasel-js/ui/components/ResizeHandle';
import { AnimatedTimeline } from '@weasel-js/ui/components/Timeline';
import { ICONS } from '../40-export/icons';
import { stoatTheme } from '../40-export/theme';
import { PoseReadout } from './PoseReadout';
import { useWalkCycle } from './useWalkCycle';
import { BINDINGS, SKINS, WALKER, createWalkerScene } from './walker';
import './Walk.css';

/** The canvas's height before its seam is dragged, and how far the seam may go, in CSS pixels. Its width is the
 *  example's. */
const CANVAS = { value: 240, min: 160, max: 300 };

/** Stoat's theme, followed in the system's color mode, and the kit's providers with Stoat's glyphs, above the app. */
export function Walk() {
  return (
    <ThemeProvider theme={stoatTheme} selection={{ mode: 'auto' }} className="walk">
      <WeaselProvider icons={ICONS}><WalkApp /></WeaselProvider>
    </ThemeProvider>
  );
}

// --8<-- [start:walk-app]
function WalkApp() {
  // The walker's document, made new on each visit: the example keeps no session.
  const [scene] = useState(createWalkerScene);
  // One animator, on one frame loop, plays the clip.
  const animator = useAnimator();
  // The skeleton bound to the scene: the body and head ride the hip, and each leg's path bends by its skin.
  const rig = useRig({ scene, skeleton: WALKER, bindings: BINDINGS, skins: SKINS });
  const timeline = useWalkCycle(animator, scene, rig);
  const [height, setHeight] = useState(CANVAS.value);
  // --8<-- [end:walk-app]
  // --8<-- [start:scene-canvas]
  return (
    <>
      <section className="walk-stage" aria-label="Walker">
        {/* No features: nothing here is edited by hand, so the canvas only draws. */}
        <SceneCanvas className="walk-canvas" height={height} scene={scene} animator={animator} />
      </section>
      <ResizeHandle
        orientation="horizontal" {...CANVAS} value={height} onInput={setHeight} onChange={setHeight}
        aria-label="Resize canvas"
      />
      <section className="walk-timeline" aria-label="Timeline">
        {timeline && <AnimatedTimeline handle={timeline} />}
      </section>
      {/* Last: its shown figures change on every frame of the walk. */}
      <PoseReadout scene={scene} />
    </>
  );
  // --8<-- [end:scene-canvas]
}
