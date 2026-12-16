/**
 * The differential test's SVG: what a document export writes, held to what the painter draws of it. See core's
 * `canvas/drawnScene.pbt.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { boundsOfPath, multiply, type Affine, type Rect } from '@weasel-js/geom';
import {
  buildDrawnSceneForTests as buildDrawnScene, carriedForTests as carried, drawnSpecFromForTests as drawnSpecFrom, itemsOfForTests as itemsOf,
  nodeOfColorForTests as nodeOfColor, pbtRunsForTests as runs, pbtTallyForTests as tally, pbtTimeoutForTests as timeoutFor,
  roundedForTests as rounded, withoutForTests as without, type DrawnSpecForTests as DrawnSpec,
} from '@weasel-js/core/test-seams';
import { sceneSvgNodes } from './sceneSvgWalk';
import type { SvgNode } from './types';

const RUNS = 300;
const drawnSpec = fc.gen().map((g) => drawnSpecFrom((min, max) => g(fc.integer, { min, max })));

interface Written { i: number; box: Rect; clips: Rect[]; hidden: boolean }

/** Every box `nodes` fill, those under a hidden node included. */
function written(nodes: readonly SvgNode[]): Written[] {
  const out: Written[] = [];
  const visit = (n: SvgNode, m: Affine, clips: Rect[], above: boolean): void => {
    const hidden = above || (n as { hidden?: boolean }).hidden === true;
    if (n.kind === 'group') {
      const at = n.transform ? multiply(m, n.transform) : m;
      const cut = n.clip ? [...clips, carried(boundsOfPath(n.clip), at)] : clips;
      for (const c of n.children) visit(c, at, cut, hidden);
      return;
    }
    const who = n.kind === 'path' ? nodeOfColor((n.fill as { color?: string }).color) : null;
    if (who === null || n.kind !== 'path') throw new Error(`the export wrote something its nodes do not draw: ${JSON.stringify(n)}`);
    out.push({ i: who.i, box: carried(boundsOfPath(n.path), m), clips, hidden });
  };
  for (const n of nodes) visit(n, [1, 0, 0, 1, 0, 0], [], false);
  return out;
}

const lines = (items: readonly Pick<Written, 'i' | 'box' | 'clips'>[]) =>
  items.map((t) => `n${t.i} ${rounded(t.box)} [${t.clips.map((c) => rounded(c)).join(' | ')}]`).sort();

describe('a document export', () => {
  it('writes each node at each box the painter draws it, hidden ones marked', () => {
    const seen = tally();
    fc.assert(fc.property(drawnSpec, (full) => {
      // Defect 5: what is under a node on a layer not exported is not written.
      const spec = without(full, 'strays');
      const painted = (s: DrawnSpec) => itemsOf(buildDrawnScene(s), s, { camera: null }).filter((t) => t.part === 'self');
      const doc = without(spec, 'annotations', 'lod', 'faded', 'poseOverrides', 'dataOverrides', 'grid');
      const items = painted(doc);
      const out = written(sceneSvgNodes(buildDrawnScene(spec) as never, { roots: buildDrawnScene(spec).roots }));
      expect(lines(out.filter((t) => !t.hidden))).toEqual(lines(items));

      if (out.some((t) => t.hidden)) seen.count('hidden written');
      const differs = (what: string, s: DrawnSpec) => { if (lines(painted(s)).join() !== lines(items).join()) seen.count(what); };
      differs('annotations left out', { ...doc, layers: spec.layers });
      differs('overrides ignored', { ...doc, nodes: doc.nodes.map((n, i) => ({ ...n, poseOverride: spec.nodes[i]!.poseOverride })) });
      differs('detail ignored', { ...doc, nodes: doc.nodes.map((n, i) => ({ ...n, lod: spec.nodes[i]!.lod })) });
      differs('copies', without(doc, 'copies'));
      differs('clips', without(doc, 'clips'));
      if (items.some((t) => spec.nodes[t.i]!.faded)) seen.count('faded written');
    }), runs(RUNS));
    for (const w of ['hidden written', 'annotations left out', 'overrides ignored', 'detail ignored', 'copies', 'clips', 'faded written']) {
      expect(seen.get(w), `${w} in ${seen.dump()}`).toBeGreaterThan(0);
    }
  }, timeoutFor(RUNS, 60));
});
