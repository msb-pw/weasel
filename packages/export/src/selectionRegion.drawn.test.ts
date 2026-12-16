import { describe, expect, it } from 'vitest';
import { createScene, IDENTITY_POSE_COMPOSITION, type RectPose } from '@weasel-js/core';
import { translate } from '@weasel-js/geom';
import { selectionRegion } from './selectionRegion';

const fill = { paint: { kind: 'solid' as const, color: '#336699' } };

describe('the crop of a container that draws copies', () => {
  // Defect 4 of `docs/superpowers/specs/2026-12-15-drawn-walk-design.md`: an expected failure until the crop reads core's content bounds.
  it.fails('4: holds its own box once, and only its children in each copy', () => {
    const scene = createScene<object, 'main', RectPose>({ systemLayers: [{ id: 'main' }], composition: IDENTITY_POSE_COMPOSITION as never });
    const g = scene.add({
      kind: 'group', layer: 'main', pose: { x: 0, y: 0, width: 100, height: 100 }, data: { background: fill }, copiesFromPose: () => [translate(200, 0)],
    });
    scene.add({ kind: 'mark', layer: 'main', parent: g, pose: { x: 40, y: 40, width: 10, height: 10 }, data: { shape: 'rect', fill } });
    // The copy draws the child alone, at 240 to 250.
    expect(selectionRegion(scene as never, [g])).toEqual({ x: 0, y: 0, width: 250, height: 100 });
  });
});
