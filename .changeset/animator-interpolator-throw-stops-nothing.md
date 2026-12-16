---
'@weasel-js/animator': patch
---

A target tween whose `interpolator` throws as it starts leaves the animation under its `cancelKey` running, with or without a `from`, on the main thread and on the compositor.

<!-- entry: fix -->
