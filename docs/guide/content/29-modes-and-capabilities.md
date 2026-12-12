# 29. Modes and capabilities

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A mode says which tools may run; capability tags say what a tool does. Entering and leaving a mode is an
    undoable step.

    The example: A side example: a "connect" mode that dims everything but ports.

    Reference: the [ontology](ontology.md), [§5.19](ontology.md#519-modes-and-capabilities-modes). Also draws on:
    `packages/modes/README.md`, `ModesDemo`.

- Capability tags
    - What a tool or contribution does: `edits-page`, `edits-anchors`, `navigation`.
- A mode
    - What it allows; soft and strict; its scope.
- The shipped modes
    - Normal, path edit, free transform, text edit, crop.
- The machine
    - Enter, commit, cancel; a strict mode as one undo step; a soft mode with a journal (Chapter 7).
- Eligibility
    - How the tool palette and contributions follow the mode.
- Decorations and scoping
    - Painters that belong to a mode; dimming what is out of scope.
- A mode of your own
    - `ModeDefinition` and the registry.
- The example
    - A connect mode, as a side example.
