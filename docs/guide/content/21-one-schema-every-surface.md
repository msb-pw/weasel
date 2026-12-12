# 21. One schema, every surface

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    The same schema draws a preferences dialog, an inspector, a tool's options, an action's parameters, a menu, and
    a toolbar.

    The example: Boxes gets a preferences dialog, an inspector for the selected box, an options bar for the box
    tool, and a last-operation panel.

    Reference: the [ontology](ontology.md), [§6.15](ontology.md#615-brushes-and-tool-options-brush),
    [§6.16](ontology.md#616-the-last-operation), [§12.2](ontology.md#122-stores-prefs),
    [§12.3](ontology.md#123-kit-settings-react), [§12.4](ontology.md#124-one-schema-every-surface), and
    [§12.5](ontology.md#125-editing-a-schema-prefs-editor). Also draws on: `conventions.md` ("Panel labels"),
    `SelectionPanelDemo`, `SharedBrushSizeDemo`.

- Sources
    - `PrefsSource`: where a surface reads and writes: a store, a plain record, or a selection.
    - Mixed values across a selection.
- App preferences
    - `PrefsForm` and `PrefsDialog`; search; pages, tabs, and panels from the schema's `as`.
- Node properties
    - A property schema for a node kind; `SelectionPanel` over the selection; every edit is an op, and one drag is one
      undo step.
- Tool options
    - `ToolOptionsSpec` on a tool; the options bar.
    - Options shared between tools (`share`), and a brush size as the standard example.
- Action params
    - `Action.params`; a dialog before, or a panel after.
    - The last operation: change a param and the command reruns in place, as one undo entry.
- Menus and bars
    - Action leaves; a group drawn `as: 'menu'` or `as: 'bar'`; `ActionBar`.
- Kit settings
    - Timings, radii, and target sizes every component reads; a package's own area; feeding them from prefs.
- A feature's settings
    - Mounting a feature's schema in the app's (`rulersSchema`, `pageGridSchema`).
- The edit protocol
    - `onInput`, `onChange`, `onCancel`: what makes a slider drag one step everywhere.
- Editing a schema itself
    - `PrefSchemaEditor`, for an app whose users define settings.
- The example
    - Four surfaces in Boxes, each a schema and a source.
