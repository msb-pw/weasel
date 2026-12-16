---
'@weasel-js/core': minor
---

`staggerSpringPose` takes `from(item, index)`, and shows each item there through its delay before it springs home.

On an adapter with `poseTarget` the item is held at `from` from the call, by a hold its spring takes over. A stagger canceled while an item waits commits that item where it stands, as a canceled spring does.

<!-- entry: new api -->
