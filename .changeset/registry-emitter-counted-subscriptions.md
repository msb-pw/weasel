---
"@weasel-js/registry": patch
---

A listener subscribed twice to an emitter stays until both of its subscriptions end. It is still called once per emit. Code that subscribes one function twice and keeps only the last unsubscribe now has to call both. This holds for `createEmitter`, `createKeyedEmitter`, and every kit store built on them.

<!-- entry: fix behavior -->
