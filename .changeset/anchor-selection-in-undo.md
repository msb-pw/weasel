---
'@weasel-js/core': minor
'@weasel-js/path-tools': patch
---

Undo and redo of a path edit that adds or removes anchors bring back the anchor selection that went with each path.

The `editAnchors` dep's `applyEdit` takes the anchor selection to leave as a sixth argument, `anchors`, and records the change in the edit's undo entry; path-tools' anchor commands pass theirs.

<!-- entry: fix api -->
