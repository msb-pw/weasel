# @weasel-js/registry

Keyed registries with a uniform reflection surface: enumerate the entries, see which ones displaced others, release any one of them, and subscribe to changes. Also the small shared pieces registries are built from: an emitter, a plain-object test, and the MIXED sentinel. No React, no DOM.

Part of [weasel](https://github.com/orochi235/weasel), a domain-agnostic
scene-graph engine for React. See the
[API reference](https://orochi235.github.io/weasel/#pkg/registry).

## Install

```sh
npm install @weasel-js/registry
```

## Usage

```ts
import { createReflectable } from '@weasel-js/registry';

const cursors = createReflectable<string>();
cursors.push('pen', 'crosshair', { source: 'kit', fallback: true });
cursors.push('pen', 'cell', { source: 'plugin' });

const [pen] = cursors.reflection.entries();
pen.value; // 'cell'
pen.shadowed; // [{ value: 'crosshair', source: 'kit', fallback: true }]

cursors.release('pen', pen.live);
cursors.get('pen'); // 'crosshair'
```

## Exports

- `createReflectable<V, K>()` — a keyed store a registry embeds. It returns a
  `Reflectable`: the write side (`push`, `set`, `release`, `delete`, `clear`,
  `bump`), `stack(key)` for one key's registrants live last, and `reflection`,
  the read-only `Reflection` (`get`, `has`, `entries`, `subscribe`,
  `getVersion`) a registry hands out. `subscribe`, `getVersion`, and `entries`
  are shaped for `useSyncExternalStore`. `layered: true` makes stacking the
  registry's contract, with no clash warning; `holdPlace: true` keeps a key
  released and pushed again in one tick where it was.
- `ReflectedEntry` — one key as `entries()` reports it: `key`, `value`,
  `source`, `live` (the registrant holding the key), and `shadowed` (the
  registrants beneath it, lowest rank first and oldest first within a rank).
- `Registrant` — one `{ value, source }` claim on a key. Each is a frozen
  object that keeps its identity, which is what `release(key, registrant)`
  takes.
- `RegisterOptions` — the `{ source }` that `push` and `set` accept.
- `createEmitter()` and `Emitter` — a listener set with `subscribe`, `emit`,
  and `size`. Every subscription has its own unsubscribe, even two of one
  listener. A listener that throws is reported to `console.error` and does not
  stop the rest.
- `createClaims()`, `Claims` and `Claim` — a slot several owners claim, showing
  the newest one's value and, when it leaves, the one beneath. An owner can
  change its value without losing its place, or raise itself to the newest.
- `createHolds(begin)` and `Holds` — keys kept until the last of their holders
  releases, with `begin` run on the first hold and what it returns on the last
  release.
- `isPlainObject(value)` and `isPlainPrototype(proto)` — plain-object tests
  that hold for objects from another realm.
- `isFiniteNumber(value)` — whether `value` is a finite number, as a type guard
  that `Number.isFinite` is not.
- `finiteOr(value, fallback)` — `value` when it is a finite number, else
  `fallback`, for a value read from outside.
- `deepEqual(a, b, { undefinedAsAbsent })` — structural equality over arrays
  and plain objects; anything else equals only itself.
- `sameList(a, b, same)` — equal elements in the same order.
- `isDev()` — whether to emit development diagnostics; false once a bundler
  defines `process.env.NODE_ENV` as `'production'`.
- `matchQuery(query, { text, tags })` and `QueryMatch` — the text search
  every finder shares: whether an entry answers a person's query, by its text
  or by a tag, ignoring case. `hasTag(tags, tag)` is the exact test for
  gathering what carries one.
- `Coverage<T>`, `CoverageByKind<U>`, `SharedLosses<T>` and `lossesOf(table, item)`
  — what a file format's writer does with every field of a type, as a table the
  compiler holds complete, and the sentences for what one item loses.
- `vocabulary(rules)`, `bagOf(vocabulary, pairs, text, warnings, unknown)` and
  `readsKey` — the keys a file's reader knows, and a file's pairs readable by
  those alone, with every other key reported.
- `Warnings` — sentences, each kept once, and lists folded into one sentence.
- `MIXED` and `Mixed` — the sentinel for a value aggregated across sources
  that disagree.

## License

MIT
