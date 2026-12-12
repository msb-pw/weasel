# 12. Gestures

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A gesture is the form input takes. Specs describe one, routes write a spec as a string, and a recognizer turns
    pointer samples into events.

    The example: A panel that logs every gesture the Boxes canvas sees, as routes.

    Reference: the [ontology](ontology.md), [§5.1](ontology.md#51-gestures) and
    [§5.2](ontology.md#52-recognizing-and-matching). Also draws on: `taxonomy.md` ("Gesture model"),
    `packages/gestures/README.md`, `GesturesDemo`, `GestureGrammarDemo`.

- Form, not meaning
    - The kinds: click, double click, drag, long-press, hover, wheel, pinch, multi-touch, key, key held, context menu,
      drop, paste, carry.
- Describing one
    - `GestureSpec`: kind, modifiers, target, phase.
    - `mod`, and the rule that a spec with no modifiers matches only unmodified input.
    - Targets: empty canvas, a body, the selected body, an affordance.
- Routes
    - The string form; `parseRoute`, `formatRoute`, `describeRoute`.
- Recognizing
    - Pointer samples to events: drag threshold, tap, double click, long-press, multi-touch.
    - The recognizer touches no DOM; the host feeds it.
- Matching
    - `matchSpec` and `specificity`.
- Under a drag
    - The pointer session: capture, lost releases, teardown.
- Keys that are not gestures
    - Polling held keys with `useKeyState`, for a game loop.
- The example
    - A live gesture log.
