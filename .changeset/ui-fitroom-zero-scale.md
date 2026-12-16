---
'@weasel-js/ui': patch
---

`FitLabel` measures its room at its layout width inside an ancestor scaled to zero, instead of publishing NaN.

<!-- entry: fix -->
