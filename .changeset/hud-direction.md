---
'@weasel-js/hud': minor
---

A HUD reads the way its canvas element does: under `direction: rtl` its buttons, list rows and menu lines start at the right. Its menus open leftward there, and swap their left and right arrow keys.

Pass `direction` to `attachHud`, `useHud` or `useHudContribution` to set it, and read it from `HudDrawCtx.direction`, which `hudMeasureEnv` measures in.

```ts
attachHud(api, hud, { direction: 'ltr' });
```

<!-- entry: new api visual -->
