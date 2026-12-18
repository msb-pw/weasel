---
'@weasel-js/stroke': major
'@weasel-js/renderer': patch
---

A trim on a short subpath far along a very long path draws its own window, not the whole subpath.

`clipRibbon`'s arc lengths now start again at each subpath, so code that clips a ribbon in a shader of its own has to
change:

- `ClipRibbon.trim` holds three floats a vertex, not four: the length along its subpath, the subpath's length where it is
  closed, and its `CLIP_*` kind.
- `clipWindow` answers `ranges`, up to three draws, each with its own `from` and `to`, in place of one `from` and `to`.
  An uncut side's bound is past any length, and `CLIP_WHOLE` shows where `from <= 0 && length <= to`.
- `ClipSubpath.offset`, `ClipRibbon.margin` and `ClipRibbon.pieces` are gone; each subpath has its own `pieces`.

```ts
for (const { firstIndex, indexCount, from, to } of clipWindow(ribbon, path, trim, seam)?.ranges ?? []) {
  setTrimWindow(from, to);
  drawIndexed(indexCount, firstIndex);
}
```

<!-- entry: breaking fix -->
