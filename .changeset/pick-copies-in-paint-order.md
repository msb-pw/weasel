---
'@weasel-js/core': patch
---

A click on a copy a container draws lands on what is painted on top there

A container's copies paint after all its children, so a click where one child's copy covers another child can now select a different node: the one whose copy is seen. `pickWalk` and everything built on it answer in that order, back to front, the marquee and the lasso included.

<!-- entry: fix -->
