---
'@weasel-js/ui': patch
---

A `ToolbarDock` drags a bar from any element carrying `useDockHandle()`'s props, with no `onPointerDown` among them.

Spread all of `props` on the handle: the dock knows it by their `data-dock-handle` attribute.

<!-- entry: behavior -->
