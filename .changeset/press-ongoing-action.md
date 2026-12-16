---
'@weasel-js/routing': minor
'@weasel-js/gestures': minor
---

An ongoing action can be bound to `pointerDown`: it starts at the press and follows the pointer to its release. The press then makes no drag, click or long-press. Such a binding used to be refused with an error. A host that feeds `createPointerRecognizer` itself answers the new optional `RecognizerSink.pressInFlight` to get the same.

<!-- entry: rank=5 new api -->
