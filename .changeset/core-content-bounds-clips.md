---
'@weasel-js/core': minor
---

Zoom to fit and `viewBounds: 'content'` leave out what a group's clip cuts away.

A group that clips its children and paints nothing itself counts for what shows of its children, not its box. A canvas
given a `geometry.boundsOf` still counts a clipping group's box whole, since that box cannot be told apart from what the
group holds.

<!-- entry: behavior -->
