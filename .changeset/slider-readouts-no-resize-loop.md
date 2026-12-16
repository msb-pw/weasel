---
'@weasel-js/ui': patch
---

A slider's readouts below its thumbs no longer raise a "ResizeObserver loop" error when one of them resizes, as when a font loads

The readouts are restaggered in the frame after the resize, rather than inside the observer.

<!-- entry: fix -->
