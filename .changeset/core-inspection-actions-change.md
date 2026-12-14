---
'@weasel-js/core': patch
---

A canvas's `inspection` dep reports a `registry` change when an action registers, leaves, or is tuned, so an
inspector listing the canvas's actions stays current without subscribing to the actions registry as well.

<!-- entry: fix -->
