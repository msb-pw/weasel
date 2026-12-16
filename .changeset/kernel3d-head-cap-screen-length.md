---
'@weasel-js/kernel3d': major
---

A 3D arrowhead is capped by its run's whole length on screen, however its segments are foreshortened.

A run whose early segments are seen nearly end-on no longer keeps a head past `maxShare`, and a long run whose last segment is seen end-on keeps its whole head and shaft. `layoutLine` now takes the run's length on screen in pixels and gives where the shaft stops as `cutPx`, pixels back from the tip; `TipSegment` is gone. `packLines` writes `LINE_FLOATS` (now 23) floats a vertex in a new layout.

```ts
// before
layoutLine(shaftHalf, length, pxPerUnit, HEAD, tip).shaftEnd;
// after
layoutLine(shaftHalf, runPx, HEAD).cutPx;
```

<!-- entry: fix visual breaking -->
