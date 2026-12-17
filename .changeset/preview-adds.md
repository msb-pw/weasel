---
'@weasel-js/core': minor
'@weasel-js/routing': minor
'@weasel-js/editing': minor
---

A gesture can preview the nodes it would add, through `previewAdds` on its handle

Answer `ProposedNode`s, each a `scene.add` spec with its id. They draw where the commit would put them, in the gesture's view and
in every other view of the scene, and are never picked, selected, saved, or undone:

```ts
start: () => ({
  previewAdds: () => [{ id: 'tick-6', kind: 'mark', layer: 'main', parent: axisId, index: 3, pose, data }],
  onEnd: (ctx, reason) => { if (reason === 'commit') addTheTick(); },
})
```

A `TransformFollower`'s `preview` may return them beside the nodes it changes, and `resolvePreviews` answers them marked
`added`. A writer with a hold of its own passes them to `hold.show(frame, proposed)`, and `scene.overrides.proposed()` lists
what is shown. A hand-written `PoseOverrides` needs a `proposed()`.

<!-- entry: rank=5 new api -->
