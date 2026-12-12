# 7. Selection and groups

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `taxonomy.md` ("Group vs Selection"), `concepts.md` ("Selection mode").

- Selection
    - A transient, immutable set of ids: `SelectionApi.get()` and `set()`.
- Selection modes
    - The modes there are, and what decides which one applies.
- Groups
    - A persistent `GroupNode`: `group` and `ungroup` reparent the selection; groups round-trip to SVG `<g>`.
- Not the same thing
    - Why a saved selection is a `string[]` and never a group, and what goes wrong when the two are conflated.
- The example
    - Select boxes in code; group two of them.
