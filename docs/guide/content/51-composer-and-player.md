# 51. Composer and player

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Splitting an app into the editor that makes a document and the small runtime that shows it.

    The example: A side example: a read-only Boxes viewer, shipped apart from the editor.

    Reference: the [ontology](ontology.md), [§1.1](ontology.md#11-what-weasel-is), [§1.2](ontology.md#12-packages),
    and [§16.3](ontology.md#163-shapes-of-app). Also draws on: `CLAUDE.md` ("What gets its own package"),
    `~/src/tracey`.

- Two consumers
    - What a player needs: load, draw, maybe play.
- Where the package lines fall
    - Runtime and authoring entries; tiers.
- A viewer
    - A canvas with `presets.view` and no editing; `viewerSelection`.
- Measuring the bundle
    - What the viewer ships.
- Going further
    - Baking at build time so the runtime ships none of the engine (Chapter 57).
- The example
    - A viewer, as a side example.
