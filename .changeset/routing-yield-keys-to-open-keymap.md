---
'@weasel-js/routing': patch
---

A key a keymap open on the canvas holding the keys binds goes to that keymap, ahead of `EditorShell`'s root command on the same key

A dispatcher with no canvas under `yieldKeys`, which `useEditorKeys` mounts, now also leaves to the canvas holding the keys every key a keymap open there keeps: one it binds, the Escape that closes it, and one a modal keymap swallows.

<!-- entry: fix -->
