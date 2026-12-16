---
'@weasel-js/diagram-formats': patch
---

Reading Graphviz DOT no longer reports attributes as dropped when nothing was lost.

Those are `colorscheme`, which it reads, an empty value, `comment`, and Graphviz's own drawing records.

<!-- entry: fix -->
