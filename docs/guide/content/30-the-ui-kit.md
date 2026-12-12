# 30. The UI kit

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    weasel's React components, their shared systems, and the headless logic underneath that the canvas-drawn
    widgets also use.

    The example: Boxes' panels are rebuilt from the kit: a dock with resizable panels, a layer list, and a toolbar.

    Reference: the [ontology](ontology.md), [§11.1](ontology.md#111-the-ui-kit-ui),
    [§11.2](ontology.md#112-headless-behavior-ui-input-ui-logic),
    [§11.6](ontology.md#116-widgets-on-the-canvas-hud),
    [§11.7](ontology.md#117-components-bound-to-a-scene-ui-canvas), and [§11.8](ontology.md#118-the-loupe-loupe).
    Also draws on: `conventions.md`, `packages/ui/README.md`, the forge workshop (`dev:forge`).

- What the kit is for
    - Chrome around a canvas, in the same tokens and the same input model as the canvas.
- Shared systems
    - Appearance props; sizing; holds with reasons; fields; focus and roving; portals.
- Families
    - A tour by family, with where to find each component.
- Layout
    - Bars, docks, sidebars, tabs, and floating panels; every seam resizable.
- Lists and trees
    - Selection as a value (Chapter 8), reorder by drag, and the layer list.
- Controls drag through the dispatcher
    - A slider's sweep is an action on a dispatcher.
- Headless logic
    - Behavior as pure functions; the measure and draw contract; one focus scope for DOM and canvas.
- Widgets on the canvas
    - The HUD: buttons, lists, and windows drawn in WebGL, with an accessible mirror.
    - When to draw a control on the canvas and when to use the DOM.
- Components bound to a scene
    - `SelectionPanel`, the layer list, rulers.
- The loupe
    - A magnifier and an eyedropper.
- The example
    - Boxes' shell rebuilt on the kit.
