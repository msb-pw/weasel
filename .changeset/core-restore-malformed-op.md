---
'@weasel-js/core': patch
---

Restoring a saved history whose add or removal no longer names its nodes throws `HistoryRestoreError`, and a best-effort restore steps past that op and reports it as `malformed`.

<!-- entry: fix -->
