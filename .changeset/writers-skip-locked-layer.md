---
'@weasel-js/core': patch
'@weasel-js/diagram': patch
'@weasel-js/svg': patch
'@weasel-js/symmetry': patch
'@weasel-js/d3': patch
'@weasel-js/path-tools': patch
'@weasel-js/kernel3d': patch
---

Nodes added with no layer of their own skip a locked or hidden first layer, as a canvas's insert already did.

That covers new pages, diagram stencils, connectors and sequences, dropped SVG files, symmetry groups, d3 bindings, outlines, and 3D inserts.

<!-- entry: fix -->
