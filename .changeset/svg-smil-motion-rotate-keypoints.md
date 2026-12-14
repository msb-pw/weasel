---
'@weasel-js/svg': minor
---

Imported SMIL `<animateMotion>` plays its `rotate` and `keyPoints` as browsers do.

It turns its target to face along its path (`auto`, `auto-reverse`) or to a fixed angle, and reaches each key point where its `keyTimes` place it, eased by `keySplines` or in steps.

A path's `rotate="auto"` turns by `@weasel-js/animator`'s track `face`, so it plays unturned until a blits release carries keys' `face`. Where `keyPoints` run back along the path or jump, the target faces the way it moves rather than the path's own direction, and the import says so.

<!-- entry: new fix -->
