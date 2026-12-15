---
'@weasel-js/hud': major
---

A HUD menu's `measure` option lays a run of text out as a `TextLine` instead of giving its width

`createMenuWidget` and `attachMenuHost` take `measure: TextMeasure`, which returns the line's width and where each code point sits on it; the menu sizes its panels from the width and places a caret from the rest. `textLine`, the default, is exported beside `textWidth`, along with the `TextLine`, `TextCell`, and `TextMeasure` types.

`textLine` and `textWidth` keep up to 1024 measured runs, by text, family, size, and weight, until a face, the shaper, or the bidi engine changes, so a menu redrawn lays out none of its text again and leaves the shared layout cache to other text. Per call, in one jsdom thread, against summing advances as before:

| | before | after |
|---|---|---|
| warm (one 21-character label) | 815 ns | 170–200 ns |
| 100 labels cycled | 440 ns | 200 ns |
| cold (a label never seen) | 450 ns | 6.8–7.3 µs |

A cold call is a full shaped layout with fallback faces, paid once per label until a face or engine changes.

```ts
// before
attachMenuHost(hud, host, { measure: (text, size, family, weight) => myWidth(text, size, family, weight) });
// after
attachMenuHost(hud, host, { measure: (text, size, family, weight) => textLine(text, size, family, weight) });
```

<!-- entry: breaking api -->
