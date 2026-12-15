---
'@weasel-js/svg': minor
---

`serializeSvg` and the CSS and SMIL writers take `idPrefix`, so two exports inlined in one page keep their ids and keyframes apart.

It begins every id the document writes and, in CSS, every keyframe name.

```ts
serializeCssAnimatedSvg(nodes, clip, { idPrefix: 'logo-' }); // #logo-wheel, @keyframes logo-wheel-opacity
```

It covers the nodes' ids and those minted for gradients, patterns, clip paths, markers, and cuts. It is an option, off by default, because a scope has to change the ids themselves: a page shares one id space, so selectors and `url(#…)` references stay apart only if the ids do, and those ids are what a reader, a script, or a stylesheet finds a node by. A single export reads back with its ids prefixed, which a consumer would notice. `decorate` is still asked by each node's own id.

<!-- entry: rank=5 new api -->
