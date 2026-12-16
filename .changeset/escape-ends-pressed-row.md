---
'@weasel-js/ui': patch
'@weasel-js/prefs-editor': patch
---

Escape ends a press on a `Tree` row, a reorderable list's row, a `FloatingPanel` or a `Bar`'s unit before it has become a drag.

The key goes no further, and the press neither drags nor picks the row. It used to pass on to the page.

<!-- entry: behavior -->
