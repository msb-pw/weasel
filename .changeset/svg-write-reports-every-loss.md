---
'@weasel-js/svg': patch
---

An SVG export reports the parts of a group's stroke, the vertex colors of a text or group, and the caret colors it cannot write.

A `strict` export refuses on each of these, so it can now reject a scene it used to write without them.

<!-- entry: fix behavior -->
