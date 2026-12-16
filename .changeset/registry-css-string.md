---
'@weasel-js/registry': minor
'@weasel-js/font': patch
'@weasel-js/forge': patch
---

`@weasel-js/registry` exports `cssString` and `cssUnescape`, which write text as a CSS string token and read one back.
`@weasel-js/font` re-exports both as before, and forge's story hosts quote their ids with the same function.

<!-- entry: api -->
