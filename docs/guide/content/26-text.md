# 26. Text

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Text is laid out by an engine with no canvas in it, painted from glyph atlases or outlines, and edited through
    a DOM overlay.

    The example: Boxes' labels become rich text edited in place.

    Reference: the [ontology](ontology.md), [§6.10](ontology.md#610-text-on-a-canvas-text-tools-text-dom),
    [§7.1](ontology.md#71-runs-and-styles-text), [§7.2](ontology.md#72-layout-and-paint-text),
    [§7.3](ontology.md#73-fonts-font), [§7.4](ontology.md#74-shaping-and-direction-text-shaping-bidi), and
    [§7.5](ontology.md#75-editing-text-in-the-dom-text-dom). Also draws on: `packages/text/README.md`,
    `packages/font/README.md`, `TextDomDemo`.

- Runs
    - Styled runs and `TextStyle`; what a run cannot express.
- Layout
    - `layoutRuns`: wrapping, alignment, line height; measuring.
- Paint
    - `paintRuns` to draw commands; recoloring without laying out again.
- Fonts
    - The registry; atlas, canvas, and outline tiers, and which one paints a glyph.
    - Registering a face from a file; fallback; late glyphs and the repaint they cause.
- Scripts
    - Shaping and bidi as opt-in packages, and what each needs.
- Text as a node
    - The text node kind, its painter, and its properties (`textTools.text`).
- Editing in place
    - `useTextEdit`: a contenteditable overlay matched to the canvas.
    - Drafts shown through overrides; one undo step per edit session.
    - Styling a range.
- Tools
    - The text tool and sticky notes; `textTools.whiteboard`.
- Text and paths
    - Text to outlines; text along a path.
- The example
    - Double-click a box to edit its label.
