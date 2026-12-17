---
'@weasel-js/core': major
---

A hand-written `PoseOverrides` needs a `proposed()` method, listing the nodes a gesture would add

A table from `createPoseOverrides`, and `scene.overrides`, already have it. One that shows no such nodes answers an empty list:

```ts
// after
const overrides: PoseOverrides<Pose> = { ...mine, proposed: () => [] };
```

<!-- entry: breaking api -->
