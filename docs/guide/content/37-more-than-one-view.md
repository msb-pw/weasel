# 37. More than one view

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Several canvases over one scene, views inside a canvas, a minimap, and parallax.

    The example: A side example: two views of one Boxes document, and a minimap.

    Reference: the [ontology](ontology.md), [§4.3](ontology.md#43-canvases),
    [§4.8](ontology.md#48-views-within-a-canvas-and-parallax), and [§5.10](ontology.md#510-input-scopes). Also
    draws on: `CanvasViewDemo`, `MinimapDemo`, `ParallaxDemo`.

- Two canvases, one scene
    - What each canvas owns (view, level-of-detail state, input scope) and what they share (the document).
    - A read-only second view: `<SceneViewCanvas>`.
    - Sharing a tool and a gesture across canvases with a yoke (Chapter 15).
- Selection across views
    - One selection or one each; Chapter 38 makes the choice explicit.
- Views inside a canvas
    - `<CanvasView>` and viewport layers; `view` and `rootView`.
    - Bindings scoped to a view.
- The minimap
    - A contribution in the canvas, or a canvas beside it; dragging the marker.
- Parallax
    - Planes with their own derived views; scene layers that stay clickable.
- DOM pinned across views
- The example
    - A split view and a minimap, as a side example off the Boxes line.
