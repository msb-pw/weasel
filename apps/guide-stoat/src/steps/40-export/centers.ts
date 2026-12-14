import type { SnapSource } from '@weasel-js/core';

/** How far a box's center pulls, in screen pixels: past the canvas's reach, as a center sits deep in its box. */
const CENTER_REACH_PX = 24;

/** Stoat's own snap source: each box's center, as a point a pointer may land on. Only the connect drag asks it, for
 *  its own gesture, so the box tool and the rulers never snap to a center. */
export const BOX_CENTERS: SnapSource = {
  id: 'stoat.centers',
  roles: ['pointer'],
  gestures: ['point'],
  reachPx: CENTER_REACH_PX,
  *collect(q) {
    const { scene, drawnBox } = q;
    if (!scene || !drawnBox) return;
    // The reach as world units: a center farther than this from a probe could never win, so it is not offered.
    const reach = q.reachWorld(q.reachPx);
    for (const node of scene.renderOrderNodes()) {
      if ((node.data as { role?: string } | undefined)?.role !== 'box' || q.exclude.includes(node.id)) continue;
      const box = drawnBox(node.id);
      if (!box) continue;
      const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      for (const probe of q.probes) {
        if (Math.hypot(at.x - probe.at.x, at.y - probe.at.y) > reach) continue;
        // A locus with no directions is a point. The mark is drawn while the result lands on it.
        yield { probe: probe.id, locus: { at, dirs: [] }, mark: { kind: 'point', at, glyph: 'center' } };
      }
    }
  },
};
