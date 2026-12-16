---
'@weasel-js/labkit': minor
---

`perTrial(make)` and `trial.mount` let an instrument hold a ref for each mounted trial, two labs open on one stored lab included.

`trial.id` is the stored trial's, so those two labs share it. `perTrial` goes by `trial.mount`, which is the same object in `render` and in `annotations.targets`:

```tsx
const paneFor = perTrial(() => createRef<HTMLDivElement>());
// render:  (ctx) => <div ref={paneFor(ctx.trial)} />
// targets: (_state, _config, trial) => [{ id: 'pane', ref: paneFor(trial), content }]
```

Code that builds a `TrialInfo` by hand, as a test calling `targets` does, adds a `mount`.

<!-- entry: new api -->
