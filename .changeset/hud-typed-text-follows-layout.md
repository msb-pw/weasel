---
'@weasel-js/hud': patch
---

A HUD menu text row puts its caret, selection, and clicks where the renderer drew the text, ligatures and joined scripts included.

The row reads each character's place off one layout of the whole line, the one the text command draws, rather than measuring pieces of it apart.

<!-- entry: fix -->
