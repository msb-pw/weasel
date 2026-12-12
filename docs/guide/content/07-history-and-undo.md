# 7. History and undo

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    One history per document: undo and redo, coalescing, journals, what an entry restores, and keeping history with
    the file.

    The example: Undo and redo buttons and a history list in Boxes; a color slider's drag undone as one step.

    Reference: the [ontology](ontology.md), [§2.4](ontology.md#24-history-history) and
    [§3.13](ontology.md#313-history-on-a-scene). Also draws on: `packages/history/README.md`, `HistoryDemo`.

- A history
    - `createHistory`, `apply`, `undo`, `redo`: the engine with no scene, shown alone first.
    - A scene keeps one: `scene.history`, `scene.undo()`, `canUndo`.
- Entries
    - A label per entry; `historyEntries`, `historyIndex`, `jumpToHistoryIndex`.
    - The limit, and what falls off.
- One step for a burst
    - Coalescing by `coalesceKey` within a time window.
    - Batches from Chapter 6 as the other way to get one step.
- Journals
    - A scoped sub-history that keeps its own steps and lands as one entry; where modes use it (Chapter 29).
- What undo restores
    - The document, and the selection recorded with the entry (Chapter 8).
- Observing history
    - `History.observe`, for a history panel.
- Keeping history with a document
    - Named here, done in Chapter 11: op factories rebuild a saved stack.
- The example
    - Undo, redo, and a clickable history list.
