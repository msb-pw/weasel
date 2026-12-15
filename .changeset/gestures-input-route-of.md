---
'@weasel-js/gestures': minor
---

`inputRouteOf(event)` writes an input event as the route it matches, and `heldModifiersOf(event)` the modifiers it holds.

A log or an inspector that shows what input arrived can print `formatRoute(inputRouteOf(event))` or `describeRoute(…)` instead of mapping event kinds to gestures itself.

<!-- entry: api -->
