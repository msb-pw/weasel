---
'@weasel-js/core': minor
'@weasel-js/text': minor
'@weasel-js/text-tools': patch
'@weasel-js/editing': patch
---

A click, marquee or lasso on text that overflows its box selects the text node.

A painter whose silhouette can reach past the pose box says where with `overflowBounds`, a box no smaller than the
silhouette that costs no layout, and `findShapeOverflow` answers it in world:

```ts
registerNodeShape({ id: 'app:callout', matches, paint, silhouette, overflowBounds: (node, pose) => tailBox(node, pose) });
```

`@weasel-js/text`'s `textLineBounds` and `roughLineBounds` are such boxes for text.

<!-- entry: fix api new -->
