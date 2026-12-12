# 43. Clips, rigs, and skins

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A timeline as data is a clip; a rig binds a skeleton to nodes; a skin bends a path by joint weights.

    The example: A side example: a jointed character that plays a clip.

    Reference: the [ontology](ontology.md), [§6.14](ontology.md#614-rigging-rig),
    [§8.4](ontology.md#84-timelines-and-clips-animator), [§8.7](ontology.md#87-rigs-and-skins-animator-core-rig),
    [§8.11](ontology.md#811-motion-from-files), and [§9.7](ontology.md#97-lottie-lottie). Also draws on:
    `ClipDemo`, `TimelineDemo`, `RigDemo`, `SkinDemo`, `RigToolsDemo`.

- Timelines
    - Tracks of keyframes over targets; events; nesting.
- Clips
    - A timeline as JSON; `toClip` and `bindClip`; naming targets (`pose:<id>`, `rig:<name>`).
- A timeline panel
    - The UI kit's timeline components over a clip.
- Skeletons
    - Joints, forward resolution, and IK.
- Rigs
    - `bindRig` and `useRig`; a rig's pose as one target.
    - A rig stored in the scene (`useRigNode`).
- Skins
    - Per-point weights; `autoSkin`; where the blend runs.
- Rigging tools
    - The bone and weight tools, each edit an op.
- Motion from files
    - Animated SVG and Lottie as clips.
- The example
    - A walk cycle, as a side example.
