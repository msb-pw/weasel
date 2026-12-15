---
'@weasel-js/svg': patch
---

`serializeSvg` escapes a decorated `<style>` as it escapes any text, writing a character XML cannot hold as U+FFFD with the warning text gets.

<!-- entry: fix data -->
