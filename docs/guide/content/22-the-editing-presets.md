# 22. The editing presets

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    What `@weasel-js/editing` gives a canvas: transforming, arranging, and styling the selection.

    The example: Boxes, which has had rotate, align, distribute, and reorder since `presets.draw` in Chapter 17,
    gets an arrange menu and a fill and stroke editor.

    Reference: the [ontology](ontology.md), [§6.1](ontology.md#61-selecting-editing),
    [§6.2](ontology.md#62-transforming-editing), [§6.3](ontology.md#63-arranging-editing),
    [§6.4](ontology.md#64-style-editing), and [§6.5](ontology.md#65-clipboard-duplicate-and-delete-editing). Also
    draws on: `packages/editing/README.md`, `AlignDemo`, `SwapDemo`, `StrokeAndFillDemo`.

- What is in the package
    - The table of presets and the actions each brings.
- Selecting
    - The select tool, marquee, lasso; entering a group by double-click.
- Transforming
    - Move and clone; resize with a rotated union box; rotate about a pivot; nudge; flip.
    - Duplicate and transform again.
    - Behaviors on a kit action: constraining a move, snapping back.
- Arranging
    - Group and ungroup; reorder; align and distribute against drawn boxes; swap.
- Style
    - `setFill`, `setStroke`, opacity; the active paints new shapes take.
    - Paint editors from the UI kit; gradient handles on the canvas; the eyedropper.
- Delete
    - The removal closure: what goes with a node.
- Rotated poses
    - What rotation asks of a painter, picking, and the handles.
- Taking part of a preset
    - `presets.arrange.align` alone; removing one action from a bundle.
- The example
    - An arrange menu and a style panel.
