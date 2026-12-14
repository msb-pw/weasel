---
'@weasel-js/modes': major
'@weasel-js/editing': major
'@weasel-js/path-tools': major
'@weasel-js/rig': major
---

Crop mode no longer allows delete, group, paste, or the slice, shape builder, girth, and rig tools

The tag those shared, `edits-page`, is five tags now: `page.edit` for the page extents, which is all `CROP` allows; `scene.edit` for delete, group and ungroup, reorder, duplicate, clone, cut, and paste; `path.edit` for slice and shape builder; `stroke.edit` for girth; and `rig.edit` for the bone and weight tools. A mode that listed `edits-page` lists whichever of these it meant.

```ts
// before
allows: ['edits-page']
// after
allows: ['scene.edit', 'path.edit']
```

<!-- entry: rank=8 breaking behavior -->
