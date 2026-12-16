---
'@weasel-js/hud': patch
---

A HUD text row puts a caret it is given inside a character cluster at the start of that cluster.

`place` used to stand the caret wherever it was told, inside an emoji sequence included, where a composition then typed joined the cluster's halves around it.

<!-- entry: fix -->
