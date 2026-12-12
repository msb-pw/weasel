# 5. Ops

!!! warning "Not written yet"
    This chapter is an outline to fill in. Each section says what it will cover; the [guide's outline](outline.md)
    places the chapter in the book.

    Draws on: `concepts.md` ("Op").

## What an op is

*To write:* An invertible mutation: `ops.insert`, `ops.delete`, `ops.setPose`, and what each one records to undo itself.

## Why not write to the scene

*To write:* What direct writes lose: undo, change tracking, and every listener that relies on ops.

## Applying ops

*To write:* Applying one op and a batch of them; what the scene does in response.

## The example

*To write:* Buttons that add and delete boxes.
