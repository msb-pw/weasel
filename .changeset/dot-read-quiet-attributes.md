---
'@weasel-js/diagram-formats': patch
---

Reading Graphviz DOT no longer reports `colorscheme`, which it reads, nor attributes that draw nothing, such as `comment`, an empty value, or Graphviz's own drawing records.

<!-- entry: fix -->
