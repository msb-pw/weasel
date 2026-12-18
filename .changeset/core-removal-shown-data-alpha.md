---
'@weasel-js/core': minor
---

A `PoseRemoval` carries `data` and `alpha`: what an override showed the removed node with, where one did.

Both are on every `RemovedNode` beneath it too. `node` still holds the stored data.

```ts
scene.onPoseWrite((_writes, removed) => {
  for (const r of removed) see(r.node, r.data ?? r.node.data, r.alpha ?? 1);
});
```

<!-- entry: api -->
