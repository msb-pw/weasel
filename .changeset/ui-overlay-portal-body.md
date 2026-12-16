---
'@weasel-js/ui': minor
---

`useOverlayPortal` also returns `body`, the body of the document its anchor is drawn in.

An overlay you portal yourself goes there when `container` is undefined: `createPortal(panel, container ?? body)`.

<!-- entry: api -->
