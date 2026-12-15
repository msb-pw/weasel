---
'@weasel-js/hud': patch
---

A HUD text row underlines only what an input method is composing, even when the composition joins a mark after it into one character.

`shownEdit` reported the composition running to the end of that cluster, so a composed letter before a lone accent underlined the accent too and put the caret after it.

<!-- entry: fix -->
