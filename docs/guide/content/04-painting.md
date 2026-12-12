# 4. Painting

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `concepts.md` ("Paint and render are separate", "Layer"), `docs/traps/rendering.md`.

- Draw commands
    - `drawOne` returns draw commands and never touches a 2D context; why that split exists.
- Painting apart from React
    - `requestRedraw`, frame loops, and `useVisibleRaf`; what triggers a repaint and what does not.
- Layers and slots
    - The scene layer, a grid layer, and the order they draw in.
- Paints and strokes
    - `paint`, `stroke`, and `paint-kinds`: fills, outlines, and the kinds of paint there are.
- The example
    - Boxes get fill, stroke, and a label; a grid goes behind them.
