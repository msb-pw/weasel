---
'@weasel-js/core': major
'@weasel-js/react': major
'@weasel-js/animator': major
---

`@weasel-js/core`, `@weasel-js/react`, and `@weasel-js/animator` take `@msb235/blits` 2.0 as their peer.

Install it beside them: `npm i @msb235/blits@^2.0.0`. Code that uses blits directly follows its 2.0 notes: a voice's `locus` is `role`, a mix's `loci` is `roles`, `color({ lerp: 'oklch' })` is `ink()`, and `plot`'s cell is the option `{ cell }`.

<!-- entry: rank=10 breaking -->
