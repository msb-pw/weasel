---
'@weasel-js/forge': patch
---

The forge dev server picks up a commit, checkout or tag within two seconds even when macOS never reports the write. It no longer rebuilds its component graph for a ref write that moves neither `HEAD` nor a tag, such as a fetch.

<!-- entry: fix -->
