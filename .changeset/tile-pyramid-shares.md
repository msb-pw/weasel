---
'@weasel-js/tiles': major
---

A `TilePyramid` frame's draws are shares to add together, no longer layers to draw over one another.

`TileFrame.draws` used to run coarse to fine, each drawn over the last. Now the quads over any point have `alpha`s that
add up to 1, each draw carries a `pass`, and no two draws of a pass overlap. Draw the ones with an `alpha` of 1 as
before, and add the rest up pass by pass in a buffer of their own:

```ts
const whole = frame.draws.filter((d) => d.alpha >= 1);
const passes = Map.groupBy(frame.draws.filter((d) => d.alpha < 1), (d) => d.pass);
// clear a transparent buffer, draw each pass into it with a blend of (one, one), then composite it
```

A change of level now shows the old level until the new one's tiles on screen are held, then mixes the two over `fadeMs`.

<!-- entry: breaking visual -->
