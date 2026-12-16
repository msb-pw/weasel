---
'@weasel-js/prefs-editor': minor
---

`KindEditor` draws one leaf kind on every surface a schema draws a leaf on at once, and the schema editor opens it from Kinds in its bar.

Pick a kind, built-in or your own, or a type, and a sample leaf of it is drawn in a preferences form, a node's
properties, a bar, tool options, a popover, a menu, and as the ghost a schema editor drags, all sharing one value.
Its attributes are edited beside them, and a strip of states holds every surface disabled, read-only, mixed, in
error, or changed. Pass `surfaces` to draw your own beside the kit's:

```tsx
<KindEditor kinds={kinds} renderers={{ rating }} startOn="rating"
  surfaces={[{ id: 'lab', title: 'Lab controls', draw: ({ leaf, value, setValue }) => <MyPanel … /> }]} />
```

<!-- entry: rank=20 new api -->
