---
'@weasel-js/core': minor
'@weasel-js/labkit': patch
---

`<SceneCanvas onToolsCreated>` also hands over the entries its presets bring beside its tools, as a second argument

```tsx
<SceneCanvas onToolsCreated={(tools, presetEntries) => inspect([...tools.ambient, ...presetEntries])} />
```

It is called again when what those entries bind changes.

<!-- entry: api -->
