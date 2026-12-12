# 5. The scene tree

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Nodes form a tree on layers: marks and groups, parents and children, local poses and frames, order, locks, and
    clips.

    The example: Each box's label becomes its child, a locked backdrop sits on a layer of its own, and two boxes go
    into a group that moves as one.

    Reference: the [ontology](ontology.md), [§3.2](ontology.md#32-nodes), [§3.3](ontology.md#33-the-tree),
    [§3.4](ontology.md#34-scene-layers), [§3.5](ontology.md#35-poses-and-frames), and
    [§3.8](ontology.md#38-what-a-container-does-for-its-children). Also draws on: `taxonomy.md` ("Node", "Marks and
    groups"), `concepts.md` ("Pose").

- Marks and groups
    - A mark draws itself and is hit by its ink; a group draws nothing and is hit anywhere in its box.
    - Having children is not a kind: a mark may have parts, and "leaf" only means no children.
- Parents and children
    - `add` with a `parent`; `childrenOf`, `ancestorsOf`, `roots`.
    - `move` to reparent, `reorder` among siblings, `remove` and what it takes with it.
- Local poses and frames
    - A child's pose is relative to its parent; `getWorldPose` composes.
    - A container's pose is a frame: moving it writes one pose, rotating it rotates its contents.
    - Rotation and `transform` on a rect pose.
    - The composition a scene uses (`RIGID_POSE_COMPOSITION`), named so later chapters can replace it.
- Scene layers
    - System layers named in the scene's type; user layers added at runtime.
    - Hiding and locking a layer or a node; `locked`, `hidden`, and `pickable`.
    - Annotation layers, kept out of export.
    - How this differs from Chapter 4's render layers.
- Render order
    - Layers bottom to top, then the tree depth-first; no child below its parent.
- Clipping
    - A node clips its children only when it declares a clip: `clip: 'outline'` or `clipFromPose`.
- Reading the tree
    - `renderOrder`, `nodesOnLayer`, and a layers panel as the tree's other view.
- The example
    - Labels as children of boxes, a backdrop layer locked against edits, and a group built in code.
