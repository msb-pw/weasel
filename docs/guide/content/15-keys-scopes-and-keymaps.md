# 15. Keys, scopes, and keymaps

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Keys are bindings; each canvas has its own input scope; a keymap is a set of bindings behind a leader key.

    The example: Keyboard shortcuts for Boxes' commands, two canvases that keep their keys apart, and an Arrange
    keymap.

    Reference: the [ontology](ontology.md), [§5.9](ontology.md#59-keys), [§5.10](ontology.md#510-input-scopes), and
    [§5.11](ontology.md#511-keymaps). Also draws on: `taxonomy.md` ("Input scope and yoke", "Keymap and leader"),
    `KeymapDemo`.

- Keys are bindings
    - A `key` spec; phases, so Delete mid-drag is ignored.
    - Chords the browser keeps.
- Who gets a key
    - The canvas last pressed or scrolled in; `claimKeys` for a page that is its canvas.
    - Text fields and modal dialogs.
- Input scopes
    - Scope, yoke, and root: what each holds and how a lookup walks them.
    - The scopes figure.
    - Sharing a tool and the gesture in flight across canvases with a yoke (and history, when they show one scene).
- Keymaps
    - A leader opens a set of bindings; tap and hold; the stack.
    - Unbound keys: modal or cascade.
    - `createKeymapContribution`; showing one with `KeymapHint`.
- Showing shortcuts
    - Reading bindings back from the registry.
- The example
    - Shortcuts for duplicate and group, a second canvas, and `A` then `L` to align left.
