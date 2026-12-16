/**
 * The differential test's crop: the region a selection exports, held to what the painter draws of it. See core's
 * `canvas/drawnScene.pbt.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import {
  buildDrawnSceneForTests as buildDrawnScene, drawnSpecFromForTests as drawnSpecFrom, isOperandForTests as isOperand, itemsOfForTests as itemsOf,
  nodeIdOfForTests as nodeIdOf, pbtRunsForTests as runs, pbtTallyForTests as tally, pbtTimeoutForTests as timeoutFor, roundedForTests as rounded,
  selfAndAboveForTests as selfAndAbove, unionOfItemsForTests as unionOfItems, withoutForTests as without, type DrawnItemForTests as DrawnItem,
  type DrawnSpecForTests as DrawnSpec,
} from '@weasel-js/core/test-seams';
import { selectionRegion } from './selectionRegion';

const RUNS = 300;
const drawnSpec = fc.gen().map((g) => drawnSpecFrom((min, max) => g(fc.integer, { min, max })));

/** `spec` with no copies drawn by what a crop of `ids` starts from: each of them, and in place of one on a layer not
 *  exported, its children. Defect 4: the crop carries such a container's own box through its copies. */
function plainStarts(spec: DrawnSpec, ids: readonly number[]): DrawnSpec {
  const starts = new Set(ids);
  spec.nodes.forEach((n, i) => {
    if (n.parent !== null && starts.has(n.parent) && !spec.layers.find((l) => l.id === spec.nodes[n.parent!]!.layer)!.visible) starts.add(i);
  });
  return { ...spec, nodes: spec.nodes.map((n, i) => (starts.has(i) ? { ...n, copies: [] } : n)) };
}

describe('the crop of a selection', () => {
  it('is the union of what is drawn at and under it, in every copy', () => {
    const seen = tally();
    fc.assert(fc.property(drawnSpec, fc.array(fc.nat(), { minLength: 1, maxLength: 3 }), (full, at) => {
      const ids = [...new Set(at.map((k) => k % full.nodes.length))];
      // The document as an export reads it: no overrides, no annotation layers, every node at full detail, off the grid.
      const read = plainStarts(without(full, 'annotations'), ids);
      const spec = { ...read, layers: full.layers };
      const doc = without(spec, 'annotations', 'lod', 'faded', 'poseOverrides', 'dataOverrides', 'grid');
      const under = (of: readonly DrawnItem[]) => of.filter((t) => selfAndAbove(spec, t.i).some((k) => ids.includes(k)));
      const items = under(itemsOf(buildDrawnScene(doc), doc, { camera: null }));
      const got = selectionRegion(buildDrawnScene(spec) as never, ids.map(nodeIdOf));
      expect(rounded(got)).toBe(rounded(unionOfItems(items)));

      const differs = (what: string, of: readonly DrawnItem[]) => { if (rounded(unionOfItems(of)) !== rounded(got)) seen.count(what); };
      const but = (s: DrawnSpec) => under(itemsOf(buildDrawnScene(s), s, { camera: null }));
      differs('annotations left out', but({ ...doc, layers: spec.layers }));
      differs('overrides ignored', but({ ...doc, nodes: doc.nodes.map((n, i) => ({ ...n, poseOverride: spec.nodes[i]!.poseOverride })) }));
      differs('detail ignored', but({ ...doc, nodes: doc.nodes.map((n, i) => ({ ...n, lod: spec.nodes[i]!.lod })) }));
      differs('faded counts', items.filter((t) => !spec.nodes[t.i]!.faded));
      differs('an unpainted group box counts', items.filter((t) => t.part !== 'frame'));
      differs('copies', items.filter((t) => !t.copied));
      if (items.length === 0) seen.count('nothing');
      if (ids.some((i) => isOperand(spec, i))) seen.count('operand');
    }), runs(RUNS));
    for (const w of ['annotations left out', 'overrides ignored', 'detail ignored', 'faded counts', 'an unpainted group box counts', 'copies', 'nothing', 'operand']) {
      expect(seen.get(w), `${w} in ${seen.dump()}`).toBeGreaterThan(0);
    }
  }, timeoutFor(RUNS, 60));
});
