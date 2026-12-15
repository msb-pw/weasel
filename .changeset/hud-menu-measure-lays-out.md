---
'@weasel-js/hud': major
---

A HUD menu's `measure` option lays a run of text out as a `TextLine` instead of giving its width

`createMenuWidget` and `attachMenuHost` take `measure: TextMeasure`, which returns the line's width and where each code point sits on it; the menu sizes its panels from the width and places a caret from the rest. `textLine`, the default, is exported beside `textWidth`, along with the `TextLine`, `TextCell`, and `TextMeasure` types.

```ts
// before
attachMenuHost(hud, host, { measure: (text, size, family, weight) => myWidth(text, size, family, weight) });
// after
attachMenuHost(hud, host, { measure: (text, size, family, weight) => textLine(text, size, family, weight) });
```

<!-- entry: breaking api -->
