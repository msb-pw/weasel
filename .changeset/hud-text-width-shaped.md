---
'@weasel-js/hud': patch
---

`textWidth` measures text as the renderer lays it out, shaped by the registered shaper and with fallback faces.

It lays the text out through the layout cache, so a string it has not seen costs a layout: about 10 times what summing advances cost, and a repeated one about twice.

<!-- entry: fix -->
