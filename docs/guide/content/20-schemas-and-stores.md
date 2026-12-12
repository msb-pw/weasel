# 20. Schemas and stores

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A prefs schema declares settings as plain data; a store keeps their values across reloads; quantities give
    numbers units.

    The example: Boxes gets preferences for its grid, its default colors, and its snapping, kept across reloads.

    Reference: the [ontology](ontology.md), [§2.5](ontology.md#25-numbers-with-units-quantity),
    [§2.6](ontology.md#26-storage-storage), [§12.1](ontology.md#121-schemas-prefs-schema), and
    [§12.2](ontology.md#122-stores-prefs). Also draws on: `packages/prefs-schema/README.md`,
    `packages/prefs/README.md`, `PrefsDemo`.

- A schema is data
    - `pref` builders return plain literals; the whole schema survives JSON.
    - The leaf kinds: number, boolean, string, enum, color, paint, and the structured ones (object, list, map, union).
    - What a leaf carries: a name, a description, a default, a range, tags.
- Shape
    - Groups (a path segment) and sections (not one); a path names a leaf.
    - Value types derived from the schema: `PrefsValues`, `ValueAt`.
- Conditions
    - `showIf` and `enableIf` as data; `when.*` tests; status with a reason.
- Numbers with units
    - A `Quantity` is a value with a unit; display kinds and parsing typed text ("1 1/2 in").
    - A unit on a leaf; unit systems an app picks; where a document's own units come in (Chapter 23).
- A store
    - `openPrefs` over a storage adapter; one record per leaf; `get`, `set`, subscribe.
    - Reads repair a stored value that no longer fits its leaf, and never write the repair back.
    - Migrations between schema versions.
- Auto and reset
    - `AUTO` for a setting that follows a computed value; `resetPlan`; one meaning on every surface.
- Reading in React
    - `usePref`, `usePrefGroup`, `usePrefToggle`.
- Storage underneath
    - Adapters (IndexedDB with a localStorage fallback, memory for tests) and `onLeave` for a last write.
- The example
    - A schema for Boxes' grid, colors, and snapping; the grid reads its spacing from the store.
