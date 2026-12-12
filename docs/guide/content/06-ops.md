# 6. Ops

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    An op is an invertible mutation; code changes the scene through ops and batches so every change can be undone
    and observed.

    The example: Buttons that add, delete, and recolor boxes.

    Reference: the [ontology](ontology.md), [§2.4](ontology.md#24-history-history) and
    [§3.12](ontology.md#312-changing-a-scene). Also draws on: `concepts.md` ("Op").

- What an op is
    - `apply`, `invert`, a label, and a coalesce key.
    - The constructors in `@weasel-js/core/ops`: `ops.insert`, `ops.delete`, `ops.setPose`, `ops.reorder`, and the rest.
- The scene's own mutators
    - `add`, `update`, `setPose`, `remove`: each recorded, each an op underneath.
    - When to call a mutator and when to build ops.
- Applying ops
    - `applyBatch(ops, label)`: several ops, one undo entry.
    - `scene.batch(label, fn)`: several mutator calls, one undo entry.
    - Transient ops: applied with no label and no history entry.
- What a write sets off
    - Subscribers, the repaint, and the scene's version.
    - The layout pass and edit passes join the same undo entry (named here; Chapters 23 and 25 use them).
- Writes that are not edits
    - `scene.untracked(fn)` for changes history must not see.
    - Refused writes: a locked node, and `unlocked(fn)`.
- An app's own ops
    - `registerOp` and `recordOp`; the reserved `kit:*` prefix.
- The example
    - Add, delete, and recolor buttons, each one batch with a label.
