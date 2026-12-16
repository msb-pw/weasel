---
'@weasel-js/core': minor
---

`fitViewToBounds` takes `zoom: 'keep'` to center bounds at the current scale, and `zoom: 'out'` to zoom out only as far as they need.

The default, `'fit'`, fits as before. `animateToBounds` and `animateViewToBounds` take the option too, and fit from where a glide in flight is heading, so `'keep'` keeps the scale it will arrive at.

<!-- entry: new api -->
