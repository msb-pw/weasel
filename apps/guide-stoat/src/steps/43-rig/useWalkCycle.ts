import { useEffect, useState } from 'react';
import { bindClip, type Animator, type Clip, type TimelineHandle } from '@weasel-js/animator';
import { sceneClipTargets, type Rig } from '@weasel-js/core';
import walkCycle from './walk-cycle.json';
import type { WalkerScene } from './walker';

/** The walk cycle as its file holds it. `bindClip` checks every field as it binds, so the parsed JSON is taken as a
 *  clip here, unchecked. */
export const WALK_CYCLE = walkCycle as Clip;

/**
 * Plays the walk cycle on the walker. Its names are bound to the scene's targets: `pose:shadow` to the shadow node's
 * pose, and `rig:walker` to the rig's pose. Answers the running timeline, for the panel to show and steer, or `null`
 * before the first effect.
 */
// --8<-- [start:use-walk-cycle]
export function useWalkCycle(animator: Animator, scene: WalkerScene, rig: Rig): TimelineHandle | null {
  const [timeline, setTimeline] = useState<TimelineHandle | null>(null);
  useEffect(() => {
    // The rig goes by the name the clip calls it, `walker`; a `pose:` name needs nothing given.
    const target = sceneClipTargets(scene, { rigs: { walker: rig } });
    const next = animator.timeline({ ...bindClip(WALK_CYCLE, { target }), label: 'Walk cycle' });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hands the panel the timeline this effect starts
    setTimeline(next);
    return () => next.cancel();
  }, [animator, scene, rig]);
  return timeline;
}
// --8<-- [end:use-walk-cycle]
