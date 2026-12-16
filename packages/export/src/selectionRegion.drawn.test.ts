import { describe, expect, it } from 'vitest';
import { createScene, IDENTITY_POSE_COMPOSITION, type RectPose } from '@weasel-js/core';
import { translate } from '@weasel-js/geom';
import { selectionRegion } from './selectionRegion';

const fill = { paint: { kind: 'solid' as const, color: '#336699' } };

describe('the crop of a container that draws copies', () => {
  // Defect 4 of `docs/superpowers/specs/2026-12-15-drawn-walk-design.md`.
  it('holds its own box once, and only its children in each copy', () => {
    const scene = createScene<object, 'main', RectPose>({ systemLayers: [{ id: 'main' }], composition: IDENTITY_POSE_COMPOSITION as never });
    const g = scene.add({
      kind: 'group', layer: 'main', pose: { x: 0, y: 0, width: 100, height: 100 }, data: { background: fill }, copiesFromPose: () => [translate(200, 0)],
    });
    scene.add({ kind: 'mark', layer: 'main', parent: g, pose: { x: 40, y: 40, width: 10, height: 10 }, data: { shape: 'rect', fill } });
    // The copy draws the child alone, at 240 to 250.
    expect(selectionRegion(scene as never, [g])).toEqual({ x: 0, y: 0, width: 250, height: 100 });
  });

  it('boxes a turned member in each copy as it does that member alone', () => {
    const scene = createScene<object, 'main', RectPose>({ systemLayers: [{ id: 'main' }], composition: IDENTITY_POSE_COMPOSITION as never });
    const g = scene.add({ kind: 'group', layer: 'main', pose: { x: 45, y: 45, width: 1, height: 1 }, data: {}, copiesFromPose: () => [translate(200, 0)] });
    const turned = scene.add({
      kind: 'mark', layer: 'main', parent: g, pose: { x: 0, y: 40, width: 100, height: 10, rotation: Math.PI / 4 } as RectPose, data: { shape: 'rect', fill },
    });
    const alone = selectionRegion(scene as never, [turned])!;
    expect(alone.height).toBeCloseTo(110 / Math.SQRT2, 6);
    const held = selectionRegion(scene as never, [g])!;
    for (const k of ['x', 'y', 'width', 'height'] as const) expect(held[k]).toBeCloseTo(alone[k], 6);
  });
});
