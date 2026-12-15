---
'@weasel-js/storage': patch
---

A record cache opened with `writable: false` adds no page listener, so an unstored `<Lab>` that React discards leaves none behind.

<!-- entry: fix -->
