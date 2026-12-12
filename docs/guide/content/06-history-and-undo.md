# 6. History and undo

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `@weasel-js/history`, `concepts.md` ("System registries": ops and op factories).

- Undo and redo
    - `@weasel-js/history`: the stack, and recording ops as they apply.
- Batches
    - Several ops that undo as one step, and a burst of edits folded into one.
- What an undo restores
    - State besides the document that an undo puts back, such as the selection at the time.
- Saving history with the document
    - `History.restore()` and `scene.restoreHistory()`: reopening a document with its undo stack.
- The example
    - Undo and redo in Boxes, with a burst of edits undone as one step.
