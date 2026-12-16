---
'@weasel-js/prefs-schema': minor
'@weasel-js/prefs': minor
'@weasel-js/routing': patch
'@weasel-js/ui': patch
'@weasel-js/prefs-editor': patch
---

`resolveOrder` orders items by key and keeps every item sharing one, so a menu, a settings form, and the schema editor list an action group alike

It moves to `@weasel-js/prefs-schema`, and `@weasel-js/prefs` still exports it. The new form takes a `keyOf`:

```ts
resolveOrder(items, leaf.order, 'end', (item) => item.key);
```

<!-- entry: api behavior -->
