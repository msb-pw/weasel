# 31. Themes, icons, and cursors

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Tokens are the one source of appearance, for CSS and for the canvas; icons are named in namespaces; cursors are
    authored.

    The example: Boxes gets a light and dark theme its canvas follows, and its own icons for its tools.

    Reference: the [ontology](ontology.md), [§11.3](ontology.md#113-themes-theme),
    [§11.4](ontology.md#114-icons-icons-icons-plugin), and [§5.17](ontology.md#517-cursors). Also draws on:
    `docs/traps/css-theme.md`, `docs/icons.md`, `ThemeDemo`.

- Tokens
    - `--wzl-*` custom properties and their TypeScript record.
- Axes
    - Mode, density, and theme as attributes that cascade.
- Defining a theme
    - `defineTheme`, pins, and extending one.
- The canvas follows
    - `ThemeProvider` and `ResolvedTheme`: painters read tokens without computed styles.
- Stances, grades, and emphasis
    - The appearance vocabulary components share.
- Overriding one component
    - Override hooks.
- A theme the user edits
    - A theme as a prefs schema.
- Icons
    - Namespaced names, tables, marks, and shipping only the icons a build names.
- Cursors
    - Authored glyphs baked to CSS cursors; painted cursors.
- The example
    - A theme switch, and icons for Boxes' tools.
