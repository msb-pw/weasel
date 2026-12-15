---
'@weasel-js/core': minor
---

`insertLayerOf(scene)` answers which layer a new top-level node goes on: the first unlocked and shown, else the first unlocked, else the first.

It is the rule a canvas's own insert already places by, exported so code adding nodes itself can default to the same layer.

<!-- entry: api -->
