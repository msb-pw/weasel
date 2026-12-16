---
'@weasel-js/labkit': minor
---

A mark goes stale when an auto lever its target depends on moves, even one the instrument works out itself and reports with `reportAuto`.

A trial's marks now snapshot and compare its config as it ran, each reported value laid over its auto path, and an annotation target's `targets(state, config)` is given that config too. A store built outside a trial takes the same overlay through `createMarkStore`'s new `asRun` option, which it applies to every config a mark is made or judged against.

<!-- entry: fix api -->
