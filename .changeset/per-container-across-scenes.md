---
'@weasel-js/guides': minor
---

One `createPerContainerStrategy` value declared in two scenes builds a strategy for each scene's container, even when the two share an id

`forget(containerId, sceneKey?)` takes the scene's key to drop one scene's container, and without it drops that id in every scene.

<!-- entry: fix api -->
