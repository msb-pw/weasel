---
'@weasel-js/core': patch
---

Restoring a saved history with a damaged add or removal throws `HistoryRestoreError`, not a `TypeError`.

A best-effort restore steps past that op and reports it as `malformed`.

<!-- entry: fix -->
