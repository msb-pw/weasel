# 36. Large scenes

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    What keeps a frame's cost tied to what is on screen: the visibility index, level of detail, tiles, streaming,
    and the render worker.

    The example: Boxes opens a document of 50,000 boxes and stays interactive.

    Reference: the [ontology](ontology.md), [§3.14](ontology.md#314-the-change-feed),
    [§3.20](ontology.md#320-streaming), and [§4.12](ontology.md#412-large-scenes). Also draws on:
    `LevelOfDetailDemo`, `StreamingDemo`, `TiledSurfaceDemo`, `docs/PERF.md`, `tests/perf/README.md`.

- Where a frame's time goes
    - The walk, the painters, the batch, the GPU; measuring before changing anything.
- The visibility index
    - A reach tree fed by the change feed; why a pan costs what is on screen.
    - What a painter must declare for it to be right: `paintBounds`.
- Picking at scale
    - The pick index and the GPU id pass.
- Level of detail
    - A painter's ladder of rungs; a node's thresholds; collapsing groups.
    - Hysteresis; what is drawn is what is hit.
- Tiles
    - A layer kept as a tile pyramid: when it wins and what it costs in memory.
    - Staling tiles by damage.
- Streaming
    - Loading a document in cells around the view: `SceneSource` and `streamScene`.
- The render worker
    - Painting off the main thread, and what changes for the app.
- The edit path
    - What each of these costs on a small scene, and when to leave it off.
- The example
    - A 50,000-box document, with each technique turned on in turn and measured.
