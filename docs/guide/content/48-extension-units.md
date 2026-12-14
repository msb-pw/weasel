# 48. Extension units

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    The seams an app or package adds to, gathered in one place, and how to ship a feature as a preset.

    The example: A side example: Stoat's own pieces (a node kind, a snap source, a behavior, a tool) packaged as one
    feature.

    Reference: the [ontology](ontology.md), [§15.1](ontology.md#151-extension-units) and
    [§15.2](ontology.md#152-shipping-a-feature). Also draws on: `extending.md`.

- The units
    - A table: what you want to add, the unit that adds it, and the chapter that introduced it.
- A node kind, end to end
    - Painter, routing, properties, inserts.
- A pose shape
    - A descriptor and a composition.
- Behaviors, actions, tools, deps
    - Which to reach for.
- Sources and strategies
    - Snap sources, layout strategies, content handlers, export formats.
- Renderer extensions
    - Paint kinds, programs, effects.
- Path-edit extensions
- Shipping it
    - A preset for behavior, a contribution for what attaches; settings as a schema.
    - Runtime and authoring halves in separate entries.
    - Public surface only.
- The example
    - `boxesFeature`, one import.
