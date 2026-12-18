---
'@weasel-js/diagram-formats': patch
---

Reading a Mermaid sequence warns of participant settings, region colors and numbering it cannot keep.

Participant metadata is also read when its keys have no quotes: `A@{ type: database }`.

<!-- entry: fix data -->
