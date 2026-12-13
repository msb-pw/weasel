# 10. Deps and the adapter

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    An action asks for live state by name; the canvas answers. The adapter is what the interaction layer reads and
    writes a scene through.

    The example: A "paint with the current color" action reads an app-owned color through a dep of Boxes' own.

    Reference: the [ontology](ontology.md), [§3.18](ontology.md#318-the-adapter) and [§5.4](ontology.md#54-deps-dependencies).
    Also draws on: `adapters.md`, `concepts/dep-sources.md`.

- What an action needs
    - `requires` names deps; the dispatcher resolves them at dispatch time.
    - `DepSchema`, typed by declaration merging.
- What a canvas publishes
    - `scene`, `selection`, `operands`, `history`, `view`, `pointer`, `applyOps`, and the rest.
- Publishing your own
    - `useDepSource(name, thunk)`; return the latest value, never a captured one.
- Overriding a dep
    - Pointing edits at something other than the selection (`operands`).
    - The pattern later chapters lean on: change what a tool creates by sourcing `insert`.
- The adapter
    - What the canvas has been building: reads (`getNodes`, `getPose`, hit-tests) and the mutators ops apply.
    - Slices: each reader asks for the part it uses.
    - `useSceneAdapter` for code outside a canvas.
- Writing one by hand
    - For a store the kit does not own, and what it gives up.
- The example
    - A color dep, and an action that requires it.
