# 5. Ops

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `concepts.md` ("Op").

- What an op is
    - An invertible mutation: `ops.insert`, `ops.delete`, `ops.setPose`, and what each one records to undo itself.
- Why not write to the scene
    - What direct writes lose: undo, change tracking, and every listener that relies on ops.
- Applying ops
    - Applying one op and a batch of them; what the scene does in response.
- The example
    - Buttons that add and delete boxes.
