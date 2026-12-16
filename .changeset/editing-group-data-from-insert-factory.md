---
'@weasel-js/editing': minor
'@weasel-js/core': minor
---

A group made by the Group action takes its data from the canvas's `group` insert factory

The action asks the `insert` dep's `peek` for the kind `group`, handing it the members' ids and their box, and keeps the answer's `data`; with no factory the group's data stays `{}`. `InsertExtras` gains `{ kind: 'group'; members }`, and `presets.group` now includes `presets.insert`.

```tsx
<SceneCanvas insertNodeFactories={{ group: () => ({ data: { role: 'group', border } }) }} />
```

An app that replaces the `insert` dep with `useDepSource` and hands the kinds it does not make to `below()` should hand `peek` down too, or its `group` factory goes unasked.

<!-- entry: new api -->
