# 18. One schema, every settings surface

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `packages/routing/src/interactions/actions/defineAction.ts`, `conventions.md` ("Panel labels").

- Action params
    - An action's `params` is a prefs group, so the last-operation panel draws its levers with no code of its own.
- The surfaces
    - The `Prefs` pane and labkit's `ControlPanel`; `PropertyPanel` as the same family laid out by hand.
- Building a schema by hand
    - Building and previewing one in `@weasel-js/prefs-editor`.
- The example
    - The box tool's corner radius becomes a parameter the user can change after drawing.
