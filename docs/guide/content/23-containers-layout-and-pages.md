# 23. Containers, layout, and pages

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A container can lay its children out, clip them, give them units, and act as a page; pages form a run with a
    structure.

    The example: Boxes gets a swimlane that lays out the boxes dropped into it, and a second page.

    Reference: the [ontology](ontology.md), [§3.8](ontology.md#38-what-a-container-does-for-its-children),
    [§3.9](ontology.md#39-layout), [§3.10](ontology.md#310-pages), and
    [§2.5](ontology.md#25-numbers-with-units-quantity). Also draws on: `concepts.md` ("Layout", "Page"),
    `LayoutDemo`, `PageGridDemo`.

- What a container does
    - Layout, clipping, units, pages, and drawing through its children: each opt-in, each a field.
- Layout strategies
    - A strategy answers where children go, where a drop lands, and what a drag previews.
    - The shipped ones: `freeform`, `tileGrid`, `snapPoint`, `slots`, `pack`, `quadtree`.
    - Naming one by a registry key so the scene still saves (Chapter 11).
- The layout pass
    - Runs after each top-level batch, inside its undo entry; never observable half-done.
    - Reflow, and children that glide (Chapter 42).
- Drops
    - A drag into a container: `resolveDrop`, drop targets, and `snapToContainer`.
- Clips
    - `clip: 'outline'` and `clipFromPose`.
- Units
    - A container's unit scope; a node's own display unit; the inspector reading both.
- Pages
    - A page is a container with `page`; the page run and its layout.
    - Adding, removing, and reordering pages as ops; the page a node belongs to.
    - Followers: a node that follows others lives on the page they share, or in the run when they span pages.
    - Page structure: sections and numbering.
- A paper layer
    - Drawing the page itself, and fitting the view to it.
- The example
    - A swimlane with a `slots` layout, and two pages.
