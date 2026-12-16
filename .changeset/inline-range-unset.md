---
'@weasel-js/ui': minor
---

`InlineRange` takes `unset`, for a field that holds no value

With `unset`, `value` only says where to draw the thumb. An edit that lands there still commits, and a canceled one calls
`onValueCancel` with no `onValueInput` before it. The default is `false`.

<!-- entry: api -->
