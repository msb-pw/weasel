---
'@weasel-js/diagram': minor
---

A diagram's containers fold to their header, then to a box, then to nothing as they shrink on screen.

This covers a container, a pool, a lane, and a body whose first row is a header, by the device pixels of its longest side: what it holds from 80, its outline with its header and title from 24, its filled box from 4, nothing below (`CONTAINER_LADDER_PX`). A press on a folded one selects the container. Nothing is written to the diagram, and `collapsed` keeps the value its author gave it. Connectors keep their routes.

A node can set its own sizes in `lod`, and one that names only `full` never folds:

```ts
{ ...spec, lod: [{ as: 'full', fromPx: 0 }] }
```

<!-- entry: rank=5 new behavior visual -->
