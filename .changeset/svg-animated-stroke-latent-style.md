---
'@weasel-js/svg': minor
---

An imported `stroke` animation on a shape whose stroke is `none` draws with the shape's own `stroke-width`, `stroke-dasharray`, caps and joins.

`SvgAnimatedFrom`'s `stroke` entry carries the stroke the shape would draw as `latent` (an `SvgLatentStroke`, exported) for the clip binder to paint.

<!-- entry: fix api visual -->
