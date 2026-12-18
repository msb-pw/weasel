---
'@weasel-js/core': minor
---

A level-of-detail change can fade, with `fadeMs` on a painter's ladder or on a view.

The new drawing fades in over the old, which then fades out from under it. Without `fadeMs` a change is made in one frame, as before. A ladder's own is dropped under `prefers-reduced-motion`; a view's covers everything it draws, and is kept there. A press lands on the new drawing from the first frame, the view stops asking for frames once every change has settled, and tiles and exports show the settled drawing.

```tsx
<SceneCanvas scene={scene} layers={{ scene: { lod: { collapseBelowPx: 24, fadeMs: 160 } } }} />
```

<!-- entry: new api -->
