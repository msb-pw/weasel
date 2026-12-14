---
'@weasel-js/modes': major
'@weasel-js/routing': major
'@weasel-js/core': major
'@weasel-js/editing': major
'@weasel-js/path-tools': major
'@weasel-js/text-tools': major
'@weasel-js/measure': major
'@weasel-js/diagram': major
'@weasel-js/rig': major
---

Capability tags are written `noun.verb`, and a mode allows or bars them by pattern

Every tag names what an entry acts on, then what it does to it: `path.create`, `anchors.edit`, `view.navigate`. The verb is one of `CAPABILITY_VERBS` (`create`, `select`, `edit`, `transform`, `sample`, `apply`, `navigate`), which the `CapabilityTag` type checks; the noun is open, and an app's own takes its namespace (`boxes:link.create`). `defineTool` throws on a tag that does not parse.

A mode's `allows` takes patterns: `path.*`, `*.create`, `*.*`. Every `navigate` tag is implicit in every mode, and `IMPLICIT_TAGS` is now `IMPLICIT_CAPABILITIES`, `['*.navigate']`. `capabilitiesAllowing(patterns)` and `capabilitiesBarring(patterns)` build what a mode allows; `capabilitiesAllowing([])` replaces `new Set(IMPLICIT_TAGS)`.

| Before | After |
|---|---|
| `navigation` | `view.navigate` |
| `creates-selection` | `node.select` |
| `creates-paths` | `path.create` |
| `creates-shapes` | `shape.create` |
| `creates-text` | `text.create` |
| `edits-anchors` | `anchors.edit` |
| `edits-text` | `text.edit` |
| `transforms-selection` | `selection.transform` |
| `samples-color` | `color.sample` |
| `applies-fill` | `fill.apply` |

```ts
// before
const mode = { id: 'draw', kind: 'soft', allows: ['creates-paths', 'creates-shapes'], scoping: false };
// after
const mode = { id: 'draw', kind: 'soft', allows: ['*.create'], scoping: false };
```

<!-- entry: rank=15 breaking new api -->
