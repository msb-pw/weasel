# 17. Presets and contributions

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Behavior ships in presets a canvas turns on through `features`, and in contributions that attach to a surface.

    The example: Boxes swaps its hand-built bindings for `presets.draw`, and packages its own connect gesture as a
    preset.

    Reference: the [ontology](ontology.md), [§5.13](ontology.md#513-contributions),
    [§5.14](ontology.md#514-presets), and [§4.7](ontology.md#47-the-view). Also draws on: `concepts.md` ("What
    `<SceneCanvas>` turns on"), `extending.md` ("Extension units", "Presets").

- A bare canvas does nothing
    - What is mounted and what is not.
- Presets
    - `features={[…]}`; the table of what each turns on.
    - `presets.view` is the only source of navigation.
    - Bundles and atoms; includes.
    - Picking by name; only what is imported ships.
- What you built is in there
    - Chapters 13 through 16's bindings, as `select`, `move`, `resize`, and the shape tools.
    - Selection's move, resize, and rotate belong to the selection, not the select tool.
- Contributions
    - An entry with optional roles: bindings, actions, deps, an overlay.
    - `SurfaceContribution`: views, layers, `attach`, frame hooks.
    - Eligibility: focus, offhand, always, claimed, capabilities, keymap.
    - `<SceneCanvas ambient>`.
- Writing a preset
    - Data first; `build(ctx)` for what must be made from the canvas.
- The example
    - `features={[presets.draw]}`, and a small preset of Boxes' own.
