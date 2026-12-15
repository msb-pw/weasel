---
'@weasel-js/ui-logic': minor
---

A cut may sit below the last row, named `LIST_END`, when `minGroup` is 0.

`LIST_END` is the name of a cut with no row below it to name. Under `minGroup: 0` it splits off an empty last group, as a cut on the first row splits off an empty first one: `cutRangeIn` lets the last cut reach the end, `withCutMoved` names `LIST_END` there and the row it lands above when it leaves, and `withCut(ids, cuts, LIST_END, { minGroup: 0 })` adds one. Under a `minGroup` of 1 or more it splits nothing and is kept as it is. No row may have its id.

<!-- entry: new api -->
