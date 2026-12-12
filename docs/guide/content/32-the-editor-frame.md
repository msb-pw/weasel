# 32. The editor frame

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    `@weasel-js/editor` assembles the parts of an editor that are the same in every editor: shell, keys, menus,
    prefs, sessions, files, pages.

    The example: Boxes moves onto `EditorShell`, and gains autosave, file commands, and a page strip.

    Reference: the [ontology](ontology.md), [§9.1](ontology.md#91-documents-in-storage) and
    [§13.1](ontology.md#131-the-editor-frame-editor). Also draws on: `packages/editor/README.md`, `apps/draw`,
    `apps/chart`.

- What the frame owns
    - Providers, the context-menu host, the shortcut sheet, the menu bar.
- Keys before a canvas is pressed
    - An app-wide dispatcher (`useEditorKeys`).
- Menus
    - `editorMenuBar` and contributing to it.
- Preferences
    - `useEditorPrefs` and the dialog; an app's schema beside the frame's.
- Sessions
    - `useSessionPersistence` and `useAutosave`; what a session record holds; reviving one.
- Files
    - New, open, save.
- Pages
    - `usePages`, page fit, the paper layer, the page strip.
- What the frame leaves to the app
    - Layout, tools, and document type.
- The example
    - Boxes on the frame, with less code than before.
