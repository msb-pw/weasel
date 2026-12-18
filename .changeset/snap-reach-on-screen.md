---
'@weasel-js/core': major
'@weasel-js/kernel3d': major
---

A snap source culls by reach on screen: `SnapCollect.reachWorld` is replaced by `inReach` and `reachBounds`.

A source you wrote asks the query about a target instead of turning pixels into a world distance, which no 3D view has:

```ts
// Before
if (Math.hypot(at.x - p.at.x, at.y - p.at.y) > q.reachWorld(q.reachPx)) continue;
// After: a point, or a box as { min, max }
if (!q.inReach(p, at)) continue;

// Before: a line at x
if (Math.abs(p.at.x - x) > q.reachWorld(q.reachPx)) continue;
// After, and for querying an index
const { min, max } = q.reachBounds(p);
if (x < min.x || x > max.x) continue;
```

Code that builds a `SnapCollect` itself spreads `createSnapReach2d(reachPx, pxPerUnit)` into it. The types are `SnapReach` and
`SnapExtent`.

<!-- entry: breaking api -->
