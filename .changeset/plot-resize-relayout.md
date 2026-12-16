---
'@weasel-js/plot': minor
---

A resized chart lays its marks out again at its new size, while the resize previews and in its undo step.

`createPlotEditingContribution` installs `plotResizeFollower`, a transform follower a host wiring its own deps can add to `transformFollowers`. `plotMarkOps(scene, rootId, marks, label)` answers the ops that replace a plot's marks, which `replacePlotData` now commits through.

<!-- entry: rank=5 fix new api -->
