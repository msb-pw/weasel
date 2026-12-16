---
'@weasel-js/ui': patch
---

A `Timeline` drag whose key or track is removed calls `onCancel`

Nothing is sent to `onInput` first, as there is no key to put back, so a caller that opened a transaction on `onInput` can close it.

<!-- entry: behavior -->
