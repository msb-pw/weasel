# 47. Diagrams

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    `@weasel-js/diagram` makes any node a diagram participant: ports, edges that follow, routing, containers,
    stencils, and layout.

    The example: Stoat replaces its own connectors with the diagram package's, and gains stencils and automatic
    layout.

    Reference: the [ontology](ontology.md), [§9.8](ontology.md#98-diagram-files-diagram-formats) and
    [§10.3](ontology.md#103-diagrams-diagram-diagram-elk). Also draws on: `packages/diagram/README.md`,
    `DiagramNodesDemo`, `DiagramEdgesDemo`, `DiagramLayoutDemo`, `DiagramElkDemo`.

- Participants
    - The `DiagramNode` trait on an ordinary node.
- Ports
    - Defaults, sites, and types.
- Edges
    - Derived nodes (Chapter 25) with routing.
    - Connecting, reconnecting, and refusing with a reason.
    - Waypoints, routing around shapes, line jumps.
- Labels
- Bodies
    - `buildBody`: a participant's outline and rows as nodes.
- Structure
    - Containers and pools; clusters.
- Stencils
    - A palette, dropped by carry (Chapter 27).
- Layout
    - Built-in plans, and ELK as a side example.
- Sequence diagrams
- Files
    - The interchange document; draw-style XML, Mermaid, DOT.
- The example
    - Stoat on `diagram`.
