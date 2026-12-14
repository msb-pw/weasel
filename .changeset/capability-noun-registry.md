---
'@weasel-js/modes': minor
---

A registry of capability nouns gives each noun a label for chrome that groups tags by noun

`registerCapabilityNoun({ name, label, description? })` adds or overrides a noun, and returns a disposer; `capabilityNounRegistry` reflects them, and `capabilityNounOf(tag)` looks one up from a tag. The kit's own nouns come registered. Matching never reads the registry, so a tag whose noun nobody registered still gates.

<!-- entry: rank=3 new api -->
