---
'@weasel-js/ui-input': minor
---

`cutKey` says what a key does to a focused cut between a list's rows.

`cutKey(press, range, axis, dir?)` answers `{ kind: 'move', gap }` for the arrows along the list (mirrored right to left along `x`) and Home and End, `{ kind: 'remove' }` for Delete and Backspace, and `null` for any other key or a chord. ui's `ItemList` and the HUD's list widget both read their cut keys from it.

<!-- entry: api -->
