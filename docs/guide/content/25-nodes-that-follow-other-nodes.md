# 25. Nodes that follow other nodes

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A node can compute its pose or its path from other nodes: connectors, live effects, boolean groups, and
    symmetry.

    The example: Boxes gets connectors that stay attached as boxes move.

    Reference: the [ontology](ontology.md), [§3.7](ontology.md#37-derived-nodes),
    [§3.14](ontology.md#314-the-change-feed), [§6.7](ontology.md#67-booleans-editing-geombooleans),
    [§6.9](ontology.md#69-path-effects-and-warps-path-tools), and [§6.13](ontology.md#613-symmetry-symmetry). Also
    draws on: `concepts.md` ("Derived node"), `DiagramEdgesDemo`, `SymmetryLabDemo`.

- Depending on a node
    - `dependsOn`, `derivePose`, `derivePath`; recomputed when a dependency changes.
    - Derivation reads shown state, so a connector follows a drag before it commits (Chapter 14).
    - Registry keys for the functions, so the scene saves.
- A connector
    - A path derived from two boxes; what happens when an end is deleted.
- What a derived node refuses
    - Writes to what it derives; how the handles know.
- Nodes drawn through their children
    - `consumesChildren`: the children are sources, the parent draws.
    - Live boolean groups: make, edit, release.
- Path effects
    - Tween, bend along, repeat along, text along; hidden sources; release and expand.
- Warps
    - A warp held on a node, and expanding it.
- Copies
    - `copiesFromPose` and symmetry groups: copies drawn from real children, and a click on a copy.
- Edit passes
    - Keeping a relation true through any edit, in the edit's own undo entry.
- The change feed
    - `changesSince`: how derived state learns what moved.
- The example
    - A connector tool, built on `dependsOn` before Chapter 47 replaces it with the diagram package's.
