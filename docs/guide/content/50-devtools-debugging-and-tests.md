# 50. Devtools, debugging, and tests

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Seeing why an input did what it did, recording and replaying a session, and testing code built on the engine.

    The example: A side example: record a Boxes session and replay it in a test.

    Reference: the [ontology](ontology.md), [§4.13](ontology.md#413-the-debug-overlay),
    [§9.9](ontology.md#99-recorded-input-replay), [§14.1](ontology.md#141-devtools-devtools),
    [§14.2](ontology.md#142-traces), [§14.3](ontology.md#143-debugging-aids), and [§14.4](ontology.md#144-testing).
    Also draws on: `devtools.md`, `docs/traps/testing.md`, `DevtoolsDemo`, `DebugOverlayDemo`.

- The dispatch trace
    - Every candidate and its verdict; predicting a press.
- The devtools panel
    - Scene tree, registry, history, frames; in-page, in a window, or as a browser extension.
- The debug overlay
- Recorded input
    - Recording input, not edits; replaying at pace or a frame per event.
- Testing
    - Driving a canvas from a test: the seams.
    - What needs a real browser.
    - Recording GL instead of drawing.
- Measuring
    - What a benchmark keeps.
- The example
    - Session replay as a side example.
