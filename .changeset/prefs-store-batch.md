---
'@weasel-js/prefs': minor
---

`PrefsStore.batch` runs several writes and tells subscribers once, of every leaf they changed

```ts
store.batch(() => {
  store.set('view.grid', false);
  store.set('view.density', 20);
});
```

<!-- entry: api -->
