---
'@weasel-js/ui': patch
---

A second finger on a `Timeline` drags and selects nothing while a key is held, on any lane

The arrow keys, Delete and the key editor are refused on every lane from the key's press until its release, and the keys no longer reach the page. A press on an empty part of a lane no longer refuses them.

<!-- entry: behavior -->
