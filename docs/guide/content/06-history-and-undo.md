# 6. History and undo

!!! warning "Not written yet"
    This chapter is an outline to fill in. Each section says what it will cover; the [guide's outline](outline.md)
    places the chapter in the book.

    Draws on: `@weasel-js/history`, `concepts.md` ("System registries": ops and op factories).

## Undo and redo

*To write:* `@weasel-js/history`: the stack, and recording ops as they apply.

## Batches

*To write:* Several ops that undo as one step, and a burst of edits folded into one.

## What an undo restores

*To write:* State besides the document that an undo puts back, such as the selection at the time.

## Saving history with the document

*To write:* `History.restore()` and `scene.restoreHistory()`: reopening a document with its undo stack.

## The example

*To write:* Undo and redo in Boxes, with a burst of edits undone as one step.
