---
'@weasel-js/hud': minor
---

The HUD's list widget splits its rows into groups with cuts that drag and move by key, as ui's `ItemList` does.

`hud.list` takes `cuts`, `onCutsChange`, `cutLabel`, `cutBusy`, `groupLabel`, and `minGroup`, and the widget gains `setCuts`. A cut's bar drags gap to gap and reports once at the release; Tab stops at each cut's bar and at the rows in the order they are drawn, as the DOM list's tab order runs, so Shift+Tab into the list lands on its last cut; Up and Down, Home and End move the cut the keyboard is on and Delete removes it; Mod+Enter on a row cuts above it. Each cut is a separator in the list's accessible tree. `LIST_END`, exported here too, names a cut below the last row.

<!-- entry: new api -->
