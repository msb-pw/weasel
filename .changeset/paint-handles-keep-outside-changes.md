---
'@weasel-js/ui': patch
---

A gradient or mesh handle's drag keeps a change made to the rest of the paint while it runs

Recoloring a stop mid-drag survives the drag's next preview, its commit, and its cancel.

<!-- entry: fix -->
