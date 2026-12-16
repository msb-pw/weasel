/**
 * The differential test's ghosts: what the preview ghost of dragged nodes and the departure ghost of removed ones
 * draw, held to what the painter draws of the same nodes. See `drawnScene.pbt.test.ts`.
 *
 * A ghost starts at its root, so what is above the root only places it: a clip above does not cut it, and a boolean
 * group above does not swallow it.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import type { Rect } from '@weasel-js/geom';
import { tally } from 'interactions/actions/pbtScene.fixture';
import { intBox, nodeIdOf, runs, timeoutFor } from './pbt.fixture';
import { buildDrawnScene, dataOf, drawnSpecFrom, without, type DrawnSpec } from './drawnScene.fixture';
import { isOperand, itemsOf, lineOf, selfAndAbove, type DrawnItem } from './drawnItems.fixture';
import { departureGhostItems, previewGhostItems, sentAway } from './drawnGhosts.fixture';


const RUNS = 200;
const drawnSpec = fc.gen().map((g) => drawnSpecFrom((min, max) => g(fc.integer, { min, max })));

/** `spec` without what the ghosts of `roots` get wrong: defects 1 and 3 under a root, 14 (a faded node ghosts whole),
 *  and 16 (a copy drawn by a container above a root, on a parallax layer, lands off its plane). */
function ghostable(spec: DrawnSpec, roots: readonly number[]): DrawnSpec {
  const s = without(spec, 'lod', 'faded');
  const above = new Set(roots.flatMap((r) => selfAndAbove(s, r).slice(1)));
  return { ...s, nodes: s.nodes.map((n, i) => ({
    ...n,
    ...(selfAndAbove(s, i).some((k) => roots.includes(k)) ? { consumes: false } : {}),
    ...(above.has(i) && s.layers.find((l) => l.id === n.layer)!.parallax ? { copies: [] } : {}),
  })) };
}

/** What the painter draws at and under `roots`, as a ghost starting there draws it. */
function fromRoots(spec: DrawnSpec, roots: readonly number[], seen: ReturnType<typeof tally>): DrawnItem[] {
  // Above a root nothing swallows it.
  const above = new Set(roots.flatMap((r) => selfAndAbove(spec, r).slice(1)));
  const opened = { ...spec, nodes: spec.nodes.map((n, i) => (above.has(i) ? { ...n, consumes: false } : n)) };
  if (roots.some((r) => isOperand(spec, r))) seen.count('operand ghosted');
  return itemsOf(buildDrawnScene(opened), opened).flatMap((t) => {
    const root = selfAndAbove(spec, t.i).filter((k) => roots.includes(k)).at(-1);
    if (root === undefined) return [];
    const cut = selfAndAbove(spec, root).slice(1).filter((k) => spec.nodes[k]!.group && spec.nodes[k]!.clip).length;
    if (cut > 0) seen.count('clips above a root');
    return [{ ...t, clips: t.clips.slice(cut) }];
  });
}

/** Both lists by layer, in order within one when a single root draws them, else in any order. */
function expectSameInk(
  spec: DrawnSpec, got: readonly DrawnItem[], want: readonly DrawnItem[], inOrder: boolean, seen: ReturnType<typeof tally>,
): void {
  for (const l of spec.layers) {
    const on = (items: readonly DrawnItem[], per?: number) => {
      const lines = items.filter((t) => spec.nodes[t.i]!.layer === l.id).map((t) => lineOf(t, per));
      return inOrder ? lines : lines.sort();
    };
    // A ghost takes its clips and copies from the stored pose, which the output grid draws by under half a dot off.
    expect(on(got, 4), `layer ${l.id}`).toEqual(on(want, 4));
    if (on(got).join() !== on(want).join()) seen.count('off the stored pose');
  }
}

describe('the preview ghost', () => {
  it('draws what the painter would with the dragged nodes where they are shown', () => {
    const seen = tally();
    const drag = fc.array(fc.record({ at: fc.nat(), pose: intBox, recolor: fc.boolean() }), { minLength: 1, maxLength: 3 });
    fc.assert(fc.property(drawnSpec, drag, (full, drags) => {
      const moved = new Map(drags.map((d) => [d.at % full.nodes.length, d]));
      const roots = [...moved.keys()];
      const spec = ghostable(full, roots);
      const shown = { ...spec, nodes: spec.nodes.map((n, i) => {
        const d = moved.get(i);
        return d ? { ...n, poseOverride: d.pose, dataOverride: d.recolor || n.dataOverride } : n;
      }) };
      const got = previewGhostItems(buildDrawnScene(spec), spec, new Map([...moved].map(([i, d]) => [
        nodeIdOf(i) as string, { pose: d.pose as Rect, data: d.recolor ? dataOf(spec.nodes[i]!, i, true) : null },
      ])));
      const want = fromRoots(shown, roots, seen);
      // Defect 2: a root's paint over its children is under them in its ghost.
      const one = roots.length === 1 && !spec.nodes.some((n) => n.badge);
      expectSameInk(spec, got, want, one, seen);
      if (want.length > 1) seen.count(one ? 'in order' : 'several');
      if (want.some((t) => t.copied)) seen.count('copied');
    }), runs(RUNS));
    for (const w of ['in order', 'several', 'copied', 'operand ghosted', 'clips above a root', 'off the stored pose']) expect(seen.get(w), `${w} in ${seen.dump()}`).toBeGreaterThan(0);
  }, timeoutFor(RUNS, 60));
});

describe('the departure ghost', () => {
  it('draws what the painter drew of a node before it was removed', () => {
    const seen = tally();
    fc.assert(fc.property(drawnSpec, fc.nat(), (full, at) => {
      const root = at % full.nodes.length;
      // Defect 15: a removed node leaves in its stored data, whatever an override showed it with.
      const spec = without(ghostable(full, [root]), 'dataOverrides');
      const want = fromRoots(spec, [root], seen);
      const scene = buildDrawnScene(spec);
      const got = departureGhostItems(scene, spec, sentAway(scene, nodeIdOf(root)));
      const ordered = !spec.nodes.some((n) => n.badge);
      expectSameInk(spec, got, want, ordered, seen);
      if (want.length > 1) seen.count(ordered ? 'in order' : 'several');
      if (want.some((t) => t.copied)) seen.count('copied');
    }), runs(RUNS));
    for (const w of ['in order', 'several', 'copied', 'operand ghosted', 'clips above a root', 'off the stored pose']) expect(seen.get(w), `${w} in ${seen.dump()}`).toBeGreaterThan(0);
  }, timeoutFor(RUNS, 60));
});
