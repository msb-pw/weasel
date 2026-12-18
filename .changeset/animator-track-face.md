---
'@weasel-js/animator': minor
---

A sampled track's `face: { offset? }` turns its subject to face the way it travels, as SVG's `rotate="auto"` does.

Each value's third number becomes the heading of its `[x, y]` path, in degrees. The heading follows the keys' path, curved by `handles` and kept by `pace`, and a clip carries `face` as it is.

<!-- entry: new api -->
