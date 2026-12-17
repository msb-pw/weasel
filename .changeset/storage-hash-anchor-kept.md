---
'@weasel-js/storage': patch
---

Deleting the last record `urlHashAdapter` remembers leaves an anchor in the URL alone, where it used to clear it.

<!-- entry: fix -->
