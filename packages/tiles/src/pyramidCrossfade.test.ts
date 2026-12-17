/** The whole view's crossfade from one level to the next, and how its quads share each point of the screen. */
import { describe, expect, it } from 'vitest';
import { createPlaneScheme, type PlaneTileKey, type PlaneTileView } from './scheme';
import { TilePyramid, type TileBudget, type TileFrame } from './pyramid';

const TILE = 256;
const scheme = createPlaneScheme(TILE);
const ALL: TileBudget = { ms: Infinity, tiles: 1e4, clock: () => 0 };
const NONE: TileBudget = { ...ALL, tiles: 0 };

const view = (x: number, y: number, scale: number, w = 800, h = 600): PlaneTileView =>
  ({ box: [x, y, x + w / scale, y + h / scale], pxPerUnit: scale });

function setup(fadeMs = 160) {
  const pyramid = new TilePyramid<PlaneTileKey, PlaneTileView, object>({
    scheme, bytesOf: () => 1, release: () => {}, floor: () => [], fadeMs,
  });
  let now = 0;
  const run = (v: PlaneTileView, ms = 16, budget = ALL, bake: (k: PlaneTileKey) => object | null = () => ({})) =>
    pyramid.run(v, now += ms, bake, budget);
  /** The view with every tile it wants held and no fade left. */
  const settle = (v: PlaneTileView) => {
    run(v, 1000);
    run(v, 1000);
    return run(v, 1000);
  };
  return { pyramid, run, settle };
}

type Frame = TileFrame<PlaneTileKey, object>;
/** The share of the point (x, y) each level's quads take. */
function sharesAt(f: Frame, x: number, y: number): Map<number, number> {
  const out = new Map<number, number>();
  for (const d of f.draws) {
    const b = scheme.boundsOf(d.at);
    if (x >= b[0]! && x < b[2]! && y >= b[1]! && y < b[3]!) out.set(d.tile.key.z, (out.get(d.tile.key.z) ?? 0) + d.alpha);
  }
  return out;
}
/** Points across `v`'s screen, off every tile edge. */
const points = (v: PlaneTileView): [number, number][] => {
  const [x0, y0, x1, y1] = Array.from(v.box) as [number, number, number, number];
  return Array.from({ length: 7 * 5 }, (_, i) => [x0 + ((i % 7) + 0.53) * (x1 - x0) / 7, y0 + (Math.floor(i / 7) + 0.47) * (y1 - y0) / 5]);
};
const total = (m: Map<number, number>) => [...m.values()].reduce((a, b) => a + b, 0);
/** Each distinct picture of a point in the view: one, where no part of it turns before another. */
const pictures = (f: Frame, v: PlaneTileView) =>
  new Set(points(v).map(([x, y]) => JSON.stringify([...sharesAt(f, x, y)].sort((a, b) => a[0] - b[0]).map(([z, s]) => [z, +s.toFixed(6)]))));

describe.each([['in', 0.75, 1.5], ['out', 1.5, 0.75]])('a zoom %s by a level', (_way, from, to) => {
  const a = view(0, 0, from), b = view(100, 100, to, 400, 300);

  it('keeps the level it showed until every tile of the next is in, then turns the whole view at once', () => {
    const p = setup();
    p.settle(a);
    const before = p.run(a).level;
    const one: TileBudget = { ...ALL, tiles: 1 };
    let f = p.run(b, 16, one);
    for (let i = 0; i < 40 && !f.fading; i++) {
      expect(pictures(f, b)).toEqual(new Set([JSON.stringify([[before, 1]])]));
      f = p.run(b, 16, one);
    }
    expect(f.fading).toBe(true);
    for (let i = 0; i < 9; i++) {
      f = p.run(b);
      const seen = pictures(f, b);
      expect(seen.size).toBe(1);
      expect([...sharesAt(f, ...points(b)[0]!).keys()].map((z) => z + 0).sort()).toEqual([before + 0, f.level + 0].sort());
    }
    f = p.run(b, 100);
    expect(pictures(f, b)).toEqual(new Set([JSON.stringify([[f.level, 1]])]));
    expect(f.fading).toBe(false);
  });

  it('shares each point between the two levels, adding up to the whole of it', () => {
    const p = setup();
    p.settle(a);
    p.run(b);
    for (let i = 0; i < 12; i++) {
      const f = p.run(b);
      for (const [x, y] of points(b)) expect(total(sharesAt(f, x, y))).toBeCloseTo(1, 6);
    }
  });

  it('overlaps no two quads of one pass', () => {
    const p = setup();
    p.settle(a);
    p.run(b);
    const f = p.run(b, 80);
    for (const [x, y] of points(b)) {
      const over = f.draws.filter((d) => {
        const r = scheme.boundsOf(d.at);
        return x >= r[0]! && x < r[2]! && y >= r[1]! && y < r[3]!;
      }).map((d) => d.pass);
      expect(new Set(over).size).toBe(over.length);
    }
  });

  it('shows the next level at once with no fade', () => {
    const p = setup(0);
    p.settle(a);
    const f = p.run(b);
    expect(pictures(f, b)).toEqual(new Set([JSON.stringify([[f.level, 1]])]));
    expect(f.fading).toBe(false);
  });
});

describe('the level crossfade', () => {
  const coarse = view(0, 0, 0.75), fine = view(0, 0, 1.5);

  it('turns round where it stands when the view goes back', () => {
    const p = setup(100);
    const z = p.settle(coarse).level;
    p.run(fine);
    const mid = sharesAt(p.run(fine, 30), 10, 10);
    expect(mid.get(z + 1)).toBeCloseTo(0.3);
    const back = p.run(coarse, 10);
    expect(sharesAt(back, 10, 10).get(z + 1)).toBeGreaterThan(0.25);
    const later = sharesAt(p.run(coarse, 20), 10, 10);
    expect(later.get(z + 1)).toBeLessThan(0.3);
    const done = p.run(coarse, 100);
    expect(sharesAt(done, 10, 10)).toEqual(new Map([[z, 1]]));
    expect(done.fading).toBe(false);
  });

  it('finishes one fade before it starts the next, and never mixes three levels', () => {
    const p = setup(100);
    p.settle(coarse);
    for (const s of [1, 1.2, 1.6, 2.2, 3, 4, 5.5, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5, 7.5]) {
      const f = p.run(view(0, 0, s), 40);
      const shares = sharesAt(f, 10, 10);
      expect(shares.size).toBeLessThanOrEqual(2);
      expect(total(shares)).toBeCloseTo(1, 6);
    }
    expect(p.run(view(0, 0, 7.5), 1000).fading).toBe(false);
  });

  it('turns during a pan that never stops uncovering tiles', () => {
    const p = setup(100);
    p.settle(coarse);
    let turned = false;
    for (let i = 0; i < 60 && !turned; i++) {
      // One tile a frame, and one or more uncovered by each frame's pan.
      const f = p.run(view(i * 60, 0, 1.5), 16, { ...ALL, tiles: 2 });
      turned = f.fading;
    }
    expect(turned).toBe(true);
  });

  it('shows an edit the next level has baked, though the fade to it has not begun', () => {
    const p = setup(100);
    p.settle(coarse);
    p.pyramid.dirtyAll();
    let left = 3;
    const f = p.run(fine, 16, ALL, () => (left-- > 0 ? {} : null));
    const fresh = f.draws.filter((d) => d.tile.key.z === f.level);
    expect(fresh).toHaveLength(3);
  });

  it('keeps the tiles of a level waiting to turn, however many others are held', () => {
    const p = new TilePyramid<PlaneTileKey, PlaneTileView, object>({
      scheme, bytesOf: () => 1, release: () => {}, floor: () => [], fadeMs: 100, minCount: 1, maxBytes: 1,
    });
    for (let i = 0; i < 4; i++) p.run(coarse, i * 1000, () => ({}), ALL);
    let f = p.run(fine, 5000, () => ({}), { ...ALL, tiles: 1 });
    for (let i = 1; i < 60 && !f.fading; i++) f = p.run(fine, 5000 + i, () => ({}), { ...ALL, tiles: 1 });
    expect(f.fading).toBe(true);
  });

  it('asks for nothing while bakes are paused', () => {
    const p = setup(100);
    p.settle(coarse);
    expect(p.run(fine, 1000, NONE).fading).toBe(false);
  });
});

describe('a zoom in and back out under a byte bound', () => {
  it('bakes no more for fading from level to level', () => {
    const bakes = (fadeMs: number): number => {
      let n = 0;
      const p = new TilePyramid<PlaneTileKey, PlaneTileView, object>({
        scheme, bytesPerTile: 1, bytesOf: () => 1, maxBytes: 242, release: () => {}, floor: () => [], fadeMs,
      });
      for (let i = 0; i <= 300; i++) {
        const s = 0.5 * 16 ** (1 - Math.abs(1 - i / 150));
        p.run({ box: [1600 - 640 / s, 1600 - 400 / s, 1600 + 640 / s, 1600 + 400 / s], pxPerUnit: s }, i * 16.7, () => (n++, {}), { ...ALL, tiles: 4 });
      }
      return n;
    };
    expect(bakes(160)).toBeLessThanOrEqual(bakes(0) * 1.02);
  });
});

describe('a tile arriving at a level on screen', () => {
  it('shares its spot with its stand-in while it fades in', () => {
    const p = setup(100);
    p.settle(view(0, 0, 0.5));
    p.settle(view(0, 0, 1));
    const panned = view(0, 900, 1);
    p.run(panned);
    const f = p.run(panned, 40);
    // Past what the still view baked around itself at its own level, within what the coarser one did.
    const [x, y] = [10, 1450];
    const shares = sharesAt(f, x, y);
    expect(shares.get(f.level)).toBeCloseTo(0.4);
    expect(total(shares)).toBeCloseTo(1, 6);
  });
});
