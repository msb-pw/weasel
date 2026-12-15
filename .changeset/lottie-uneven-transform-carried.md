---
'@weasel-js/lottie': patch
---

`writeLottie` trims a path under an uneven scale or a skew where the CSS and SMIL writers do, and scales its stroke as SVG does.

Such a path is written in its own coordinates, its group carrying the transform; a transform that turns, moves and scales evenly is still baked into the geometry. The warning that a stroke takes the mean scale is gone; a stroke kept the same width on screen under such a transform is written at the mean scale, warned.

<!-- entry: fix data visual -->
