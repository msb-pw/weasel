---
'@weasel-js/plot': minor
---

A dragged chart mark follows the pointer on the axis it was pressed on, and the axis fits the new data on release.

This holds for an xychart's value axis, a gantt's time axis, and a radar's radius, so a lone gantt task's bar now moves mid-drag. `compilePlot` and each `PlotCompiler` take an optional `PlotHold` (`{ domain }`) to lay out on a held axis, and a `PlotEditor` answers the one its drag holds through `hold(data)`.

<!-- entry: fix api -->
