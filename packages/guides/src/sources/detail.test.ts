/** Sibling edges and gaps as the view draws the siblings: one it does not draw offers none. */
import { describe, expect, it } from 'vitest';
import { createLodState, type LodState } from '@weasel-js/core';
import { alignmentSnapSource } from './alignment';
import { spacingSnapSource } from './spacing';
import { moveBy, sceneOf } from './testing/session';

/** One walk of a view that drew each of `rungs`. */
function draw(state: LodState, rungs: Record<string, string>): void {
  const rec = state.begin('scene');
  for (const [id, rung] of Object.entries(rungs)) rec.record(id, { rung, skip: rung !== 'full' });
  rec.end();
}

describe('alignment to siblings under level of detail', () => {
  /** A box 3 units off its sibling's left edge, dragged. */
  const aligned = (state: LodState) => {
    const { scene, ids } = sceneOf([{ x: 103, y: 200, width: 50, height: 50 }, { x: 100, y: 0, width: 80, height: 50 }]);
    return { target: ids[1]!, drag: moveBy({ sources: [alignmentSnapSource()], scene, ids: [ids[0]!], lod: state }) };
  };

  it('follows the rung the sibling shows, frame by frame, through a zoom during the drag', () => {
    const state = createLodState();
    const { target, drag } = aligned(state);
    const x = (rung?: string) => {
      draw(state, rung === undefined ? {} : { [target]: rung });
      return Math.round(drag.by(0, 0).point.x);
    };
    expect([x(), x('none'), x('full'), x('box'), x('none')]).toEqual([-3, 0, -3, -3, 0]);
  });

  it('measures the siblings once while what the view draws stands still', () => {
    const state = createLodState();
    const { target, drag } = aligned(state);
    let asked = 0;
    const counting: LodState = { ...state, rungOf: (id) => { asked++; return state.rungOf(id); } };
    const { scene, ids } = sceneOf([{ x: 103, y: 200, width: 50, height: 50 }, { x: 100, y: 0, width: 80, height: 50 }]);
    const held = moveBy({ sources: [alignmentSnapSource()], scene, ids: [ids[0]!], lod: counting });
    for (let i = 0; i < 20; i++) { draw(state, { [target]: 'full' }); held.by(i / 100, 0); }
    expect(asked).toBeLessThan(5);
    expect(drag.by(0, 0).held).toBe(true);
  });
});

it('offers no gap to a sibling the view does not draw', () => {
  // Gaps of 10 between the first two; the dragged box is 13 from the second.
  const boxes = [{ x: 0, y: 0, width: 20, height: 20 }, { x: 30, y: 0, width: 20, height: 20 }, { x: 63, y: 0, width: 20, height: 20 }];
  const { scene, ids } = sceneOf(boxes);
  const state = createLodState();
  const drag = moveBy({ sources: [spacingSnapSource()], scene, ids: [ids[2]!], lod: state });
  expect(Math.round(drag.by(0, 0).point.x)).toBe(-3);
  draw(state, { [ids[0]!]: 'none' });
  expect(drag.by(0, 0).held).toBe(false);
});
