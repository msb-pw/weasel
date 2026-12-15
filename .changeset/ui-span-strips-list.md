---
'@weasel-js/ui': patch
---

`SpanStrips` lists its rows in a `<ul>` of `<li>`s, not `div`s with list roles, and draws its playhead beside that list, not in it.

A stylesheet that reached the playhead as the list's last child reaches it as the list's next sibling.

<!-- entry: rank=-5 behavior -->
