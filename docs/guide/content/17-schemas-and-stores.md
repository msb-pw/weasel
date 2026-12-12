# 17. Schemas and stores

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `packages/prefs/README.md`, `packages/prefs-schema/README.md`.

- A prefs schema
    - Groups of typed leaves with names, defaults, ranges, units, and hints; the `pref` builders in `@weasel-js/prefs-schema`.
- A store
    - `openPrefs`: keeping values for a schema, and where they are stored.
- Repairing stored values
    - A stored value that no longer fits its leaf.
- Conditions, tags, and scopes
    - A value kept separately per document, layout, or mode.
- Prefs as CSS
    - `prefsCss`: custom properties so a stylesheet can follow a setting.
- The example
    - Boxes gets preferences for grid spacing, snapping, and theme, kept across reloads.
