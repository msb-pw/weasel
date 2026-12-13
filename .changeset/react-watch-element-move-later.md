---
'@weasel-js/react': patch
---

`watchElementMove` no longer raises a ResizeObserver loop when started inside another observer's delivery.

On an element with no area it now starts its resize watch from the next task. A presented lab with marks on its instrument raised "ResizeObserver loop completed with undelivered notifications" as it mounted.

<!-- entry: fix -->
