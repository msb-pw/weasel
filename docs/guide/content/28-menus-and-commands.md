# 28. Menus and commands

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A menu holds no code: its rows name actions. The same data draws a context menu, a menu bar, and a command
    palette.

    The example: Boxes gets a context menu, a menu bar, and a command palette.

    Reference: the [ontology](ontology.md), [§5.21](ontology.md#521-menus-on-a-canvas) and
    [§11.5](ontology.md#115-menus-menu). Also draws on: `packages/menu/README.md`, `ContextMenuDemo`.

- A menu is data
    - Rows naming registered actions; labels, shortcuts, and disabled states read from the registry.
    - Value rows: a checkbox or a slider in a menu.
- Context menus
    - `menu.context` as a binding; what was under the pointer; Shift+F10.
- The menu bar
    - Contributions that merge; access letters.
- The command palette
    - Every registered action, searchable.
- Shortcut sheets
    - Bindings read back for display.
- The model underneath
    - A controller with no DOM: placement, typeahead, and the submenu triangle.
- Menus drawn on the canvas
    - The HUD's menu host, for a surface with no DOM over it.
- The example
    - Three surfaces over one set of actions.
