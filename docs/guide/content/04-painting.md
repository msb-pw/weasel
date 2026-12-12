# 4. Painting

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Painters return draw commands; the canvas paints on its own frame, apart from React; render layers stack in
    slots; paints and strokes are data.

    The example: Boxes draws its own boxes with a fill, a stroke, and a label, over a grid.

    Reference: the [ontology](ontology.md), [§2.2](ontology.md#22-paint-and-stroke-paint-stroke-paint-kinds),
    [§2.7](ontology.md#27-shared-react-pieces-react), [§4.1](ontology.md#41-draw-commands),
    [§4.4](ontology.md#44-the-paint-loop), [§4.5](ontology.md#45-render-layers-and-slots), and
    [§4.6](ontology.md#46-painters). Also draws on: `concepts.md` ("Paint and render are separate", "Layer"),
    `docs/traps/rendering.md`.

- Draw commands
    - `drawOne` returns commands; it never touches a drawing context.
    - The command kinds: a path, a group, text, an image, sprites, a shader quad.
    - A group's transform and clip; why a returned tree must never be mutated.
- Paint is data
    - `Fill` and `Stroke`; solid colors and gradients; `none` and `inherit`.
    - Stroke width, cap, join, dash, and alignment; lengths in world units or `{ px }`.
    - Arrowheads are stroke style (`markerEnd`), and the line stops short of the head.
    - Patterns, images, and registered paint kinds exist; Chapter 22 edits them and Chapter 48 adds one.
- Replacing the default painter
    - The scene slot's `drawOne(node, pose)`; drawing from `node.data`.
    - A label: a text command, with fonts left at their defaults until Chapter 26.
- Painting is not rendering
    - The canvas paints from its own animation frame; `requestRedraw` and one paint per tick.
    - A scene change and a view change both paint without a React render.
    - Pixels lead the DOM by a frame: when that matters, and `getPaintedVersion` and `syncPaint` for when it does.
    - Nothing paints in a hidden tab.
    - Frame loops in an app's own code run behind `useVisibleRaf`.
- Render layers and slots
    - A `RenderLayer` is a named draw function, in world or screen space.
    - The standard slots and their order; passing a config, a layer, or `null`.
    - A custom slot placed with `after` or `before`.
    - A layer's `deps`, and what caching does and does not skip.
    - Render layers are not scene layers (Chapter 5).
- A grid behind the boxes
    - `createGridLayer` in the `grid` slot; snapping to it waits for Chapter 19.
- The example
    - A painter for boxes (rounded rect, fill, stroke, centered label) and a grid layer under the scene.
