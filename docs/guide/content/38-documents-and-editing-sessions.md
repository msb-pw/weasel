# 38. Documents and editing sessions

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A document holds what is saved and undone; a session holds what one editor is doing with it. Separating them
    gives tabs, split views, and viewers.

    The example: A side example: two tabs, each a document with its own history, and two sessions on one of them.

    Reference: the [ontology](ontology.md), [§3.17](ontology.md#317-editing-sessions) and
    [§3.16](ontology.md#316-selection). Also draws on: `editing-sessions.md`, `EditingSessionsDemo`.

- Two kinds of state
    - The document: nodes, layers, document values, history.
    - The session: selection, the view, the active tool, previews.
- A session
    - `createEditingSession`; what a canvas takes from one.
- Several documents
    - One history per document; switching tabs.
- Several sessions on one document
    - Independent selections and previews; whose overrides are whose.
- Viewers
    - A session that never writes.
- What saving a session means
    - Restoring the view and selection on reopen, apart from the file.
- The example
    - Tabs and a split, as a side example.
