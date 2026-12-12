# 42. Animating a scene

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Scene motion is shown through overrides and holds and committed once, so undo, saving, and derived nodes stay
    correct mid-flight.

    The example: A side example: boxes ease in on load, glide when a layout reflows, and the camera eases to a
    selection.

    Reference: the [ontology](ontology.md), [§3.15](ontology.md#315-overrides),
    [§8.5](ontology.md#85-animating-a-scene-core), and [§8.6](ontology.md#86-presentation-core). Also draws on:
    `AnimationDemo`, `PathMotionDemo`, `PoseBlendDemo`, `VertexColorAnimationDemo`, `PresentationDemo`.

- Pose targets
    - A node's pose as an animator target; where the shown value lives.
- Moving a node
    - `tweenPose` and `springPose`; a move that follows undo (`rewind`).
- Animating writes
    - `animateOnSetPose`: every pose write eases; `instantPose` to opt out.
    - Arrivals and departures.
- Reflow
    - Siblings gliding as a layout changes (Chapter 23).
- Several writers on one node
    - Plies and holds in the override table: a drag over an animation.
    - Pose runs: frames through a hold, one commit.
- Momentum
    - A thrown node.
- The camera
    - `useViewAnimation`; easing to bounds; shakes.
- Other targets
    - Node data, vertex colors, travel along a path.
- Presentation
    - Stepping through pages.
- What cannot go to the compositor, and why
- The example
    - Ease in on load, as a side example.
