---
'@weasel-js/animator': patch
---

Under React's Strict Mode, an animation started in an effect no longer writes its `from` into the document on the remount.

An animator unmounting cancels what it runs as before, committing each where it stands, but one no frame has shown yet leaves its target's committed value as it started it.

<!-- entry: fix -->
