---
'@weasel-js/editor': patch
---

A menu row in `EditorShell`'s bar that aliases a preference shows and changes its value

A shell given both `prefs` and `menus` draws the bar over the store's schema, values, and writes. An app that drew the kit's `MenuBar` itself through `topbar` only to bind those rows can pass `menus` instead.

<!-- entry: fix -->
