---
'@weasel-js/core': minor
'@weasel-js/text-tools': patch
'@weasel-js/editing': patch
---

A click, marquee or lasso on text that overflows its box selects the text node.

A painter whose silhouette can reach past the pose box opts in with `overflowsPose`, and `findShapeOverflow` answers
the box it reaches to:

```ts
registerNodeShape({ id: 'app:callout', matches, paint, silhouette, overflowsPose: () => true });
```

<!-- entry: fix api new -->
