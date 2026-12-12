# 18. Picking, affordances, and cursors

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    What is under the pointer, the handles drawn around a selection, and a cursor that predicts what a drag would
    do.

    The example: Boxes gets a connection handle on each selected box, picked ahead of any tool, with a cursor of
    its own.

    Reference: the [ontology](ontology.md), [§4.11](ontology.md#411-devices),
    [§5.15](ontology.md#515-affordances-and-chrome), [§5.16](ontology.md#516-picking), and
    [§5.17](ontology.md#517-cursors). Also draws on: `concepts.md` ("Picking", "Affordance", "Hover cursors predict
    the drag route"), `CursorDemo`.

- Picking
    - Ink, not boxes: fills, strokes, and tolerance in screen pixels.
    - `geometry.picking`, `pickEvery`, `boundsOf`.
    - Target sizes are kit settings, and scale with the device.
- Affordances
    - Regions, each with a shape, a paint, and a hit kind: one declaration for drawing and hitting.
    - `ChromeState`; the resize and rotation handles as shipped affordances.
    - `composeAffordanceLayer`.
- Hits are claims
    - A press on chrome reaches its owner under any tool; `claimed` eligibility.
- Showing and hiding chrome
    - Chrome ids and visibility rules.
- Cursors
    - Affordance, then predicted action, then tool.
    - `Action.cursor`, and keeping `enabled` truthful.
    - Authored cursors: glyphs, marks, and brushes too big to be a CSS cursor.
- The example
    - A custom handle with its own binding and cursor.
