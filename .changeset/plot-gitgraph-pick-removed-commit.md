---
'@weasel-js/plot': patch
---

A git graph cherry-pick whose commit is removed stops the replay with "no such commit" rather than copying the commit that took its id.

The pick is renamed to an id no commit holds, such as `#1 (removed)`.

<!-- entry: fix -->
