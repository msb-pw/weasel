---
'@weasel-js/ui': minor
---

A `ToolbarDock` dock can wrap a row too long for it onto further lines, instead of squeezing its bars into their menus.

Give the dock's spec `wrap: true` (`{ id: 'top', edge: 'top', wrap: true }`). Each bar keeps its full length, and one too long for a line of its own still squeezes. A dragged bar drops among the bars of the line under the pointer, and far-end bars that wrap keep to the far end of their line.

<!-- entry: rank=5 new api -->
