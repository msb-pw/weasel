---
'@weasel-js/replay': minor
---

An input recorder says how many events it holds while it records, through `eventCount()` and `subscribe(listener)`

```ts
const events = useSyncExternalStore(recorder.subscribe, recorder.eventCount);
```

<!-- entry: api -->
