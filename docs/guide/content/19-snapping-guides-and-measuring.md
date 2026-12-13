# 19. Snapping, guides, and measuring

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    One snap session ranks every source together; grids, rulers, guides, alignment, and measurements plug into it.

    The example: Boxes snaps to its grid and to other boxes, with alignment guides and rulers.

    Reference: the [ontology](ontology.md), [§5.18](ontology.md#518-snapping),
    [§6.11](ontology.md#611-placement-aids-guides), and [§6.12](ontology.md#612-measuring-measure). Also draws on:
    `snapping.md`, `AlignmentGuidesDemo`, `packages/guides/README.md`.

- The pieces
    - The `snap` dep, a session, sources, the resolver, the readout.
    - A gesture never talks to a source.
- The model
    - Probes, loci, candidates, and the subspace a gesture is held to.
- Ranking
    - Targets over fallbacks, points over lines, then distance on screen; reach in pixels.
- Modifiers
    - Constrain and suspend.
- Grids
    - `createGridPreset`; spacing per axis; a container's own grid.
- Rulers and guides
    - `createRulers`; guides kept in a `GuideStore` outside the document, each drag one undo step.
- Alignment and spacing
    - Sibling edges, equal gaps, spacing hints.
- Measuring
    - Measurements as nodes on an annotation layer; the measure tool and its readout.
- Writing a source
    - A source for Boxes' own geometry.
- An action that snaps
    - Asking the session from a custom drag.
- The example
    - Grid, alignment, rulers, and a snapping toggle.
