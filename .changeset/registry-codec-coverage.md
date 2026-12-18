---
'@weasel-js/registry': minor
---

A file format's reader or writer can declare what it does with every field, and report exactly what it drops.

`Coverage<T>` is a table with a rule for every field of `T`, so a field the type gains fails to typecheck until someone decides what happens to it. `lossesOf` gives the sentences for what one item loses.

```ts
const NODE: Coverage<Node> = {
  id: 'kept',
  pinned: { lost: 'Pins were dropped.', unless: (v) => !v },
  cache: { inert: 'recomputed on load' },
};
for (const { lost } of lossesOf(NODE, node)) warnings.add(lost);
```

A field the codec reports itself, because telling a loss takes more than the field's own value, is `'warned'`.

`vocabulary` and `bagOf` do the same for a reader: it can read only the keys it declares, and every other key in the file is reported. A rule's `unless` is given the value and a way to look up what the file sets beside it. `Warnings` collects the sentences, each once.

<!-- entry: rank=5 new api -->
