---
'@weasel-js/svg': major
---

An imported SVG marker lasts as long as the strokes that use it, and still draws after a save and reload.

`svgNodesToKitDrafts` and `unpackSvgFiles` no longer register it: `parseSvg` gives the stroke a `{ key, drawing }`
reference where it gave a bare key. To use an imported marker on other strokes by key, register the entry `parseSvg`
lists in `markers`.

<!-- entry: fix data breaking behavior -->
