---
'@weasel-js/diagram': patch
---

A port on a figure drawn from open lines, such as an actor, a user or a boundary, sits in the same place wherever its node is: an actor's east and west ports are beside it, never on its spine.

Where a ray meets nothing, `portsOnOutline` now puts a port in the box the outline is painted in, as `portsOf` does.

<!-- entry: fix visual -->
