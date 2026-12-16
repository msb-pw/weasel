---
'@weasel-js/core': minor
---

`<SceneCanvas>` and `<Canvas>` take a `tileBudget` prop setting what their tiled layers share each frame.

It takes `TileBudgetOptions` (`ms`, `tiles`, `bytes`), each unset field at `DEFAULT_TILE_BUDGET`'s, and a change applies from the next frame with the tiles held kept. `TileHost` gains `setBudget(budget)`, which the prop goes through.

```tsx
<SceneCanvas scene={scene} tiles={{ backdrop: {} }} tileBudget={{ ms: 4, bytes: 64 * 1024 * 1024 }} />
```

<!-- entry: new api -->
