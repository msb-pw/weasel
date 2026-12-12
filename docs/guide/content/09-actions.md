# 9. Actions

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    An action is what the user means to do, declared once and run the same way from a button, a menu, a key, or a
    drag.

    The example: Delete, duplicate, and group become actions that Boxes' buttons trigger, each disabled when it
    cannot run.

    Reference: the [ontology](ontology.md), [§5.3](ontology.md#53-actions). Also draws on: `concepts.md`
    ("Action"), `hooks.md` ("Actions and bindings"), `extending.md` ("Custom actions").

- Intent, apart from input
    - Gesture, action, interaction: three words, and which chapters own each.
- A descriptor
    - `id`, `label`, `requires`, `enabled`, `eligible`, and an `invoker`.
    - `timing: 'immediate'` and `run`; ongoing actions wait for Chapter 14.
- Registering
    - The actions registry and `ActionsProvider`; registrants stack per id.
    - `defineAction`.
- Triggering
    - `registry.trigger(id, params)`: one commit path for buttons, palettes, keys, and gestures.
    - Reading the registry to draw a button: label, enabled, and why not.
- Params
    - An action's inputs; a parametric action (`nudge` with a magnitude).
    - Params as a schema the user can edit afterward (Chapter 21).
- Refusing
    - `enabled`, refusals with a reason, and notices.
- The kit's actions
    - The standard table, and that a canvas registers only what its features name.
    - Undo and redo are actions too.
- The example
    - Boxes' buttons call `trigger`; their disabled state comes from `enabled`.
