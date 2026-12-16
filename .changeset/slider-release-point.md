---
'@weasel-js/ui': patch
---

A `Slider` drag commits the point it was released at, even where no move reached it

This covers a thumb, a region, every thumb moved together, and a slider driven by `useDetents`.

<!-- entry: fix -->
