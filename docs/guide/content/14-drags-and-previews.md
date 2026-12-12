# 14. Drags: ongoing actions and previews

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    An action that runs over a drag holds a handle, shows its work through overrides, and writes the document once.

    The example: Boxes moves and resizes by dragging, with a live preview and one undo step per drag.

    Reference: the [ontology](ontology.md), [§3.15](ontology.md#315-overrides),
    [§5.7](ontology.md#57-ongoing-actions), and [§5.8](ontology.md#58-behaviors). Also draws on: `concepts.md`
    ("Ongoing handle", "Pose override"), `taxonomy.md` ("Hand-off", "Gesture overlay").

- An ongoing action
    - `timing: 'ongoing'`; `start` returns a handle; `onMove`, and `onEnd` with `'commit'` or `'cancel'`.
- Showing without writing
    - Document state and shown state; `scene.overrides`.
    - Setting an entry, mutating in place, `commit`.
    - Why a preview must not be an edit: undo, saving, and other readers.
- Previews from a handle
    - `previewIds`, `previewPose`, `previewData`; the ghost layer; `publishPreviews`.
    - `overlay()` for chrome that displaces nothing: a marquee.
- One commit
    - Promote to the document with one write, then clear.
- Cancel
    - Escape, lost capture, and what is put back.
- Several writers
    - Plies and holds, in brief; Chapter 42 returns to them.
- Behaviors
    - `ActionBehavior`: shaping a move each frame and at the end; `clampMinSize`, `snapBackOrDelete`.
- Handing a drag on
    - `'pass'` from `onMove`, and the empty handle at `start`.
- The kit's move and resize
    - The same shape, already written; turning them on is Chapter 17's subject.
- The example
    - A move action written by hand, then the kit's `move` and `resize` bound in its place.
