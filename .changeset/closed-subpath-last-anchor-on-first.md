---
'@weasel-js/geom': patch
---

A closed subpath's last anchor moved onto its first stays its own anchor, so later anchors keep their numbers.

`anchorsToPath` writes the straight closing edge after it as a curve whose controls sit on its ends, which `pathToAnchors` reads back as straight. A stroke draws that seam with no zero-length closing edge.

<!-- entry: fix -->
