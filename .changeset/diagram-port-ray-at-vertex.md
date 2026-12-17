---
'@weasel-js/diagram': patch
---

Ports on figures drawn from open lines, such as an actor or a user, stay put at its sides as the node moves.

Where a ray meets nothing, `portsOnOutline` now puts a port in the box the outline is painted in, as `portsOf` does.

<!-- entry: fix visual -->
