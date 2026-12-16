---
'@weasel-js/ui': patch
---

A `UnitField` calls `onCancel` whenever typing that read as a number ends without a commit

That now includes typing that returns to the value it began from, and typing that ends in an offset or a clear, whose `onOffset` or `onClear` follows. A caller that passes only `onChange` and `onCancel` hears it too.

<!-- entry: behavior -->
