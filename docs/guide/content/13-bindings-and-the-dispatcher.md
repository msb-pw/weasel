# 13. Bindings and the dispatcher

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A binding pairs a gesture with an action. The dispatcher decides which binding wins, the same way for every
    input.

    The example: A click selects a box, a click on empty canvas clears, and Delete deletes, each a binding; a trace
    shows why each won.

    Reference: the [ontology](ontology.md), [§5.5](ontology.md#55-bindings) and
    [§5.6](ontology.md#56-the-dispatcher). Also draws on: `dispatcher.md`, `taxonomy.md` ("Interaction"),
    `RoutingDemo`.

- A binding
    - `{ spec, actionId, opts }`; an action's `defaultBinding`.
    - Options: an id, params (plain or thunked), a target predicate.
- Adding and changing bindings
    - The `actions` prop: add, override, remove; ambient bindings.
- One input, end to end
    - Normalize, match, filter, rank, walk; `enabled()` has the last word.
    - The pipeline figure.
- Which binding wins
    - Named view, scope tier, specificity, context, registration order.
    - The fallthrough figure, read top to bottom.
- Asking without running
    - `resolveOnly`, `explain`, and the dispatch record.
- Passing
    - An immediate action that returns `'pass'`.
- Not only canvases
    - The dispatcher on any element; a drag on a control is an action too.
- The example
    - Hand-written select, clear, and delete bindings, with a panel printing each dispatch record.
