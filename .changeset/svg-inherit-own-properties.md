---
'@weasel-js/svg': patch
---

SVG import reads `inherit` on a property that does not inherit (`opacity`, `stop-color`, `stop-opacity`, `display`, `clip-path`, `vector-effect`, `baseline-shift`) as its parent's value, and `initial` or `unset` as the initial value.

<!-- entry: fix visual -->
