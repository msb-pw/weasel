---
'@weasel-js/modes': major
'@weasel-js/routing': major
---

Normal mode allows an app's own capability tags, and any mode can allow every tag but a few with `allows: { except }`

`ModeDefinition.allows` takes a list, which refuses every tag it leaves out, or `{ except: [...] }`, which allows every tag but those. `NORMAL` is now `{ except: ['edits-anchors', 'edits-text'] }`, so a tool tagged with a tag of the app's own works in normal mode with nothing registered. A mode that lists its tags, path edit's or an app's strict mode, still refuses one it does not name.

What a mode allows is now an `AllowedCapabilities`, `{ has(tag) }`: the type of `ActiveMode.allowedCapabilities`, `RuleCtx.allowedCapabilities`, `AssemblyInputs.allowedCapabilities`, and `DEFAULT_ALLOWED_CAPABILITIES`. A `Set` is still one, so code passing a set compiles unchanged; code that iterates one, or spreads `NORMAL.allows`, changes:

```ts
// before
const normal = { ...NORMAL, allows: [...NORMAL.allows, 'edits-text'] };
// after
const normal = { ...NORMAL, allows: { except: ['edits-anchors'] } };
```

<!-- entry: rank=6 breaking new api behavior -->
