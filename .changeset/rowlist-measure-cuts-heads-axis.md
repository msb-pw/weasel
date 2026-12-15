---
'@weasel-js/ui-logic': minor
---

`measureRowList` lays out a list's cut bars, its group heads, and a line of rows along `x`.

`RowListFace` takes `axis`, `cuts` (`{ names, minGroup?, editable?, label?(group), busy?(group) }`, the names as `cuts.ts` gives them) and `head?(group)`, which answers a head's text, wrapped as `ItemList` wraps it, or the size of content that is not text. `RowListLayout` answers `axis`, a `CutBarBox` per cut (its grip, label, spinner, and line pieces) and a `GroupHeadBox` per head, beside the rows; `rowSpansOf` gives the rows' extents along the axis for `gapAt`. `CUT_GRIP_SIZE`, `CUT_SPINNER_SIZE`, and `CUT_MIN_EXTENT` are the sizes `CutBar` draws with.

<!-- entry: new api -->
