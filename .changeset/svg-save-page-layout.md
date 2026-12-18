---
'@weasel-js/svg': minor
---

`svgDocumentPageLayout` reads back how a saved SVG document lays its pages out: direction, gap, alignment, origin and pasteboard.

Pass it to `createPageRun` beside the pages. Without it, pages that did not start at the origin reopen there, and their content does not.

```ts
const pages = svgDocumentPages(parsed);
if (pages) createPageRun(scene, pages, svgDocumentPageLayout(parsed));
```

<!-- entry: rank=2 new api data -->
