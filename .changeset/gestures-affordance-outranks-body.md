---
'@weasel-js/gestures': patch
---

A binding on a named affordance outranks one on the node kind beneath it, so a press on a handle reaches the handle.

`affordance:<k>` now ranks above `kind:<k>` and `kind:<k>:selected` at the same tier: a double-click on a diagram waypoint or label handle over a path goes to the handle, not the path's edit trigger.

<!-- entry: behavior fix -->
