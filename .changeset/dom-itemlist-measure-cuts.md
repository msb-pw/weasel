---
'@weasel-js/ui': minor
---

`domItemList.measure` gives the box `ItemList` draws for a list with cuts, group heads, or `axis="x"`.

A group head is measured as its text content, wrapped at the list's width; for a head whose text does not say how big it is, pass `headSize(group)` on the state with the size of what `renderGroup` draws inside the head's padding.

<!-- entry: fix api -->
