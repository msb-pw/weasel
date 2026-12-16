---
'@weasel-js/renderer': minor
---

`cullDrawCommands` drops text commands whose glyphs cannot reach the screen, as it does text layers.

Text whose font is still loading is kept, so drawing it still asks for the font.

<!-- entry: perf behavior -->
