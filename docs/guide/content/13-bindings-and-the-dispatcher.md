# 13. Bindings and the dispatcher

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `dispatcher.md`, `taxonomy.md` ("Interaction"), `concepts.md` ("Ongoing handle").

- Bindings and interactions
    - A binding joins a gesture to an action from Chapter 8; the pair is an interaction.
- Keyboard bindings
    - Keyboard activations are bindings to actions too.
- Ongoing actions
    - A drag holds an ongoing handle, shows a live preview, and commits once as one undo step.
- How the dispatcher picks a winner
    - View, tier, specificity, context, then registration order.
- Input scopes
    - Scopes, and the dispatcher on any element, not only a canvas.
- The example
    - Move and resize on Boxes by dragging; rebind marquee to Shift+drag; add a keybinding.
