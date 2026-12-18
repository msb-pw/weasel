---
'@weasel-js/geom': major
'@weasel-js/core': major
---

`PathBuilder` measures a path far from 0 from an origin without being asked, and `autoOrigin()` is gone

Drop the call; `build()` now does what it asked for. A path with a coordinate `ORIGIN_THRESHOLD` (16,384) or more from
0 comes back with an `origin` and `coords` stored as offsets from it, so code that reads `coords` directly goes through
`worldCoords(path)`. To store the points as given, set the origin yourself:

```ts
new PathBuilder().autoOrigin().moveTo(x, y); // before
new PathBuilder().moveTo(x, y);              // after
new PathBuilder().setOrigin(0, 0).moveTo(x, y); // no origin, wherever the points are
```

<!-- entry: rank=5 breaking api -->
