# 27. Clipboard, drop, and paste

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Content arrives as gestures: paste, drop, and carry. Handlers turn files and text into nodes.

    The example: Boxes pastes boxes between documents, takes dropped images, and gets a stencil palette to drag
    from.

    Reference: the [ontology](ontology.md), [§5.20](ontology.md#520-content-arriving),
    [§6.5](ontology.md#65-clipboard-duplicate-and-delete-editing), and [§9.3](ontology.md#93-svg-svg). Also draws
    on: `IngestionDemo`, `EditingDemo`.

- Copy, cut, paste
    - Nodes between canvases; what a paste keeps of ids, parents, and dependencies.
    - The system clipboard: SVG and plain text.
- Drop and paste are gestures
    - `DropSpec` and `PasteSpec`, bound to `ingest` like any other.
- Content handlers
    - A registry by MIME type; images, SVG, text.
    - Writing one for an app's own format.
- Placement
    - Where arriving content lands.
- Carry
    - A press that starts on chrome and ends on a canvas: `startCarry`, a ghost, and a drop target.
- SVG in
    - `parseSvg` to drafts to nodes, and what does not survive.
- The example
    - A palette of box styles dragged onto the page.
