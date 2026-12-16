---
'@weasel-js/history': minor
'@weasel-js/core': minor
---

An op marked `sessionOnly` is left out of a saved history, and the undo steps on both sides of it are kept.

Set it on an op that changes only what no document saves, such as a panel's layout, and on its inverse. An op that merely has no `name` still cuts the snapshot there.

<!-- entry: new api data -->
