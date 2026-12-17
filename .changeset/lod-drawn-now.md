---
'@weasel-js/core': minor
---

A group takes the level-of-detail ladder its kind's painter declares, and an affordance can ask whether a node is drawn.

A rung's `paint` gets `ctx.viewKey`, one object per view, to keep a summary by. `ChromeState.drawnNow()` answers a reader of the rung each node is drawn at in that view, or `null` for one not drawn, so a handle is not offered where nothing shows; `<Canvas>` takes it as `drawnNow`, and `<SceneCanvas>` fills it in.

<!-- entry: new api -->
