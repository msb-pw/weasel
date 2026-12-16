---
'@weasel-js/ui-logic': minor
---

`measureButton`, `measureRowList` and `measureMenuPanel` lay their parts out from the right where the `MeasureEnv`'s new optional `direction()` answers `'rtl'`. `mirrorRect` does the same to a rect, and `rowListAlong` reads a point on the scale of `rowSpansOf`, which a line of rows running left has negated.

`MenuPanelMetrics` and `RowListLayout` gain a required `direction`, for code that builds one by hand.

<!-- entry: api fix -->
