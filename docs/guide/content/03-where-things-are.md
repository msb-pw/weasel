# 3. Where things are: poses, world, and view

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A pose is a node's geometry; the view is the transform between the world and the screen; four words for four
    surfaces.

    The example: Boxes gets a page of a fixed size, and buttons that pan, zoom, and fit the view in code.

    Reference: the [ontology](ontology.md), [§1.3](ontology.md#13-words-with-fixed-meanings),
    [§3.5](ontology.md#35-poses-and-frames), and [§4.7](ontology.md#47-the-view). Also draws on: `concepts.md`
    ("Pose", "Paint and render are separate"), the Terminology section of `CLAUDE.md`.

- A pose is a node's geometry
    - The rect pose: `x`, `y`, `width`, `height`, and what each means with no parent involved yet.
    - The pose's shape is the app's to choose: a note that rotated, path, and 3D poses exist, and where each returns
      (Chapters 5, 24, and 45).
    - Reading and writing one: `scene.get(id).pose`, `scene.setPose`.
- World and screen
    - World units and screen pixels; why nodes never store pixels.
    - `View`: the world point at the canvas's top-left, and a scale per axis.
    - Converting between the two: `clientToWorld`, `viewportWorldRect`.
- Moving the view in code
    - The canvas ref: `setView`, `getView`, `subscribeView`.
    - A view prop makes the canvas controlled, and what that costs (one sentence; Chapter 4 explains).
    - Zooming about a point (`zoomAt`), fitting bounds (`fitViewToBounds`, `useFitOnce`), and going home.
    - Limits: zoom bounds and `clampView`.
    - Navigation by wheel, pinch, and keys exists and comes from a preset; it waits for Chapter 17.
- Four words for four things
    - Workspace, canvas, page, and scene, with a figure that labels each on one screenshot.
    - Where a HUD or overlay anchors: "inside the workspace" and "on the page" are different rects.
- DOM that follows the world
    - Positioning an element from `subscribeView` so it moves on the frame the pixels move.
- The example
    - A white page at world (0, 0) drawn behind the boxes, and buttons for zoom in, zoom out, and fit.
