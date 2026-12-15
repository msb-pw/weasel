---
'@weasel-js/storage': patch
---

A record cache opened with `writable: false` adds no listener to the page, so an unstored `<Lab>` that React discards mid-render leaves none behind.

<!-- entry: fix -->
