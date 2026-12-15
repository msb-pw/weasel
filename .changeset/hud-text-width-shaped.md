---
'@weasel-js/hud': patch
---

`textWidth` measures text as the renderer lays it out, shaped by the registered shaper and with fallback faces.

A string it has not measured since the last face or engine change costs a shaped layout, about 15 times what summing advances cost; one it has is read from what the hud keeps, about a quarter of what summing cost.

<!-- entry: fix -->
