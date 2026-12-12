# 24. Paths

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Path geometry, path poses, the pen and the other path tools, and editing a path's anchors.

    The example: A side example: a pen tool, and a connector whose curve is edited by hand.

    Reference: the [ontology](ontology.md), [§2.1](ontology.md#21-geometry-geom),
    [§3.6](ontology.md#36-pose-descriptors), [§6.7](ontology.md#67-booleans-editing-geombooleans), and
    [§6.8](ontology.md#68-paths-path-tools). Also draws on: `path-operations.md`, `packages/path-tools/README.md`,
    `PathPoseDemo`, `PathAnchorEditDemo`.

- Path geometry
    - A `Path` is segments in a frame; SVG `d` in and out (`pathFromD`).
    - Measuring, sampling, and splitting; flattening for hit-tests.
- A path as a node
    - Path poses and `pathPoseDescriptor`; the geometry lives in the node's box.
    - What the rect-driven actions do to a path pose.
- Drawing
    - The pen: clicks and drags to anchors and handles.
    - The pencil, and fitting a stroke to curves.
- Editing
    - Path edit as a mode you enter; anchors, handles, and bending a segment.
    - Anchor selection; snapping handles.
- Commands
    - Join, simplify, offset, reverse, add extremes, outline a stroke.
- Cutting and combining
    - The knife; pathfinder commands; the Shape Builder tool.
- Shaping tools
    - A survey of the brush-like tools, and where each is documented.
- Stroke width along a path
    - Per-vertex widths and the Girth tool.
- Taking it on
    - `pathTools.paths` and its sibling presets; `RESHAPE_TOOLS`.
- Extending path edit
    - `PathEditExtension`, in brief; Chapter 48 has the rest.
- The example
    - A pen tool in the palette, and editing a connector's curve, as a side example.
