import { describe, expect, it } from 'vitest';
import { AUTO_POSE_DESCRIPTOR, createScene, type PoseDescriptor, type RectPose } from '@weasel-js/core';
import { computeFitView } from './minimapMath';

describe('a minimap fitted to a group that paints its box', () => {
  // Defect 17 of `docs/superpowers/specs/2026-12-15-drawn-walk-design.md`: an expected failure until the box is counted.
  it.fails('17: frames the box', () => {
    const scene = createScene<object, 'main', RectPose>({ systemLayers: [{ id: 'main' }] });
    const pose = { x: 0, y: 0, width: 100, height: 100 };
    scene.add({ kind: 'group', layer: 'main', pose, data: { background: { paint: { kind: 'solid', color: '#336699' } } } });
    const fit = (f: unknown) => computeFitView(scene, { width: 50, height: 50 }, f as never, AUTO_POSE_DESCRIPTOR as PoseDescriptor<RectPose>);
    expect(fit('scene')).toEqual(fit({ kind: 'world', rect: pose }));
  });
});
