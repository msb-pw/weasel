# 8. Selection and groups

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Selection is a transient set of ids that undo restores; a group is a node. Click policy belongs to the
    selection.

    The example: Select boxes from a list beside the canvas; group and ungroup the selection.

    Reference: the [ontology](ontology.md), [§2.8](ontology.md#28-selection-as-a-value-select) and
    [§3.16](ontology.md#316-selection). Also draws on: `taxonomy.md` ("Group vs Selection"), `concepts.md`
    ("Selection mode").

- Selection is state, not structure
    - `SelectionApi`: `get`, `set`, subscribe; immutable values.
    - A saved selection is an array of ids the app holds.
- Who holds it
    - The scene's selection, the canvas's `selection` prop, and a `SelectionContext` for panels.
    - A canvas nothing writes (`viewerSelection`), and `selectable={false}`.
- Drawing it
    - The selection outline and the union box (as a preset here; its internals are Chapter 18's).
- Click policy
    - `single` and `multi`; the extend and range keys; a click rule, not a cap.
    - The same rules as a value with no canvas (`@weasel-js/select`), which lists and trees share.
- Selection and history
    - An entry records the selection; undo puts it back.
    - Removed, hidden, and locked nodes leave it.
- Groups
    - `group` and `ungroup` as ops that create or dissolve a node and reparent.
    - Why a selection is never stored as a group.
- What edits act on
    - Operands: the selection by default, and anything else an app names (Chapter 10 shows how).
- The example
    - A list of boxes that selects on click, and Group and Ungroup buttons.
