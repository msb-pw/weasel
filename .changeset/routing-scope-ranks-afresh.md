---
'@weasel-js/routing': patch
'@weasel-js/core': patch
---

A canvas nested in another's children lets its presets' deps cover its own, as a canvas of its own does.

An `<InputScope>` under a `<DepRank>` now ranks its own dep sources from 0 rather than at the `<DepRank>`'s rank, since ranks order the sources of one scope. A source inside it that should sit above that scope's defaults names its rank.

<!-- entry: fix behavior -->
