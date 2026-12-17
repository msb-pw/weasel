---
'@weasel-js/audio': patch
---

A bus of `synthVoices: 'worklet'` voices keeps to its `voiceLimit` while the main thread is stalled.

Booked notes steal by `steal` as each one starts. Where `play()` voices fill the bus, one note sounds past the limit until the main thread runs again.

<!-- entry: fix -->
