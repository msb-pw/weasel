---
'@weasel-js/svg': minor
---

`svgNodesFromKit`'s `include` can answer `'children'`: write what is under a node and nothing of its own.

The children are written in the node's place, inside its clip and in each copy it draws, with no `<g>` around them. `true`
and `false` mean what they did.

<!-- entry: api -->
