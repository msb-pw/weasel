/** A reach for source tests that call `collect` without a session. Test-only: nothing in the package imports it. */
import type { SnapReach } from '@weasel-js/core';
import { add, sub, type Vec3 } from '@weasel-js/geom/3d';

/** Everything within `r` world units of a probe, whatever camera looks on. */
export function ballReach(r: number): SnapReach<Vec3> {
  const half: Vec3 = { x: r, y: r, z: r };
  return {
    reachPx: 8,
    reachBounds: ({ at }) => ({ min: sub(at, half), max: add(at, half) }),
    inReach({ at }, target) {
      const { min, max } = 'min' in target ? target : { min: target, max: target };
      const off = (k: 'x' | 'y' | 'z') => Math.max(min[k] - at[k], 0, at[k] - max[k]);
      return Math.hypot(off('x'), off('y'), off('z')) <= r;
    },
  };
}
