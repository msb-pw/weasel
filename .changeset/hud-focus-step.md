---
'@weasel-js/hud': minor
---

A HUD widget that Tab or Shift+Tab focuses hears which way focus moved.

`Widget.onFocusChange(focused, how?)` gets `how.step`, `'next'` or `'prev'`, when `hud.moveFocus` gave it focus, so a widget with stops of its own enters at its first or its last. A focus given any other way passes no `how`.

<!-- entry: api -->
