---
'@weasel-js/diagram-formats': patch
---

Reading draw-style XML no longer reports text settings on a shape that has no text.

An icon whose style sets its label below it, or underlines it, said that its text was moved or changed, though it had none.

<!-- entry: fix -->
