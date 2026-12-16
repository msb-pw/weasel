---
'@weasel-js/core': minor
---

`drawnParts` and `nodeGates(scene).parts` say which parts of a node are drawn: its own paint, its children, both, or neither.

A node on a hidden layer draws nothing of its own, but its children on other layers still draw. `hidden` cannot say that;
`parts` can.

```ts
import { nodeGates, DRAWS_SELF, DRAWS_CHILDREN } from '@weasel-js/core';

const parts = nodeGates(scene).parts(id);   // ancestors counted
if (parts & DRAWS_SELF) paint(id);
if (parts & DRAWS_CHILDREN) scene.childrenOf(id).forEach(visit);
```

`nodeGates` takes a second argument, `layerDraws`, for a view that draws fewer layers than the scene shows. `partsAtRung`
applies a level-of-detail rung to the answer, and `ownCopiesOf` gives the copies a container draws of its children. All
of it holds for a 3D scene but `ownCopiesOf`, whose copies lie in the scene's plane.

<!-- entry: api -->
