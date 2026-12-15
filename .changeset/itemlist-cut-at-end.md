---
'@weasel-js/ui': minor
---

An `ItemList` with `minGroup={0}` draws, drags and keys a cut below its last row.

A cut named `LIST_END` (exported beside `ItemList`) draws after the last row, End and a drag take a cut there, and an arrow brings it back onto a row. A list that closed with a placeholder row for its cut to name can drop the row and pass `LIST_END`.

<!-- entry: new -->
