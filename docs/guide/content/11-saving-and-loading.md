# 11. Saving and loading

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A scene serializes to JSON and back, with its history, its document values, and its versions.

    The example: Boxes saves to a file and reopens it with its undo history; a grid setting travels with the
    document.

    Reference: the [ontology](ontology.md), [§2.6](ontology.md#26-storage-storage),
    [§3.11](ontology.md#311-document-values), and [§3.19](ontology.md#319-saving-and-loading). Also draws on:
    `scene-serialization.md`.

- Snapshots
    - `scene.toJSON()` and `loadScene()`; `loadState` on a live scene.
    - The JSON's shape: nodes, layers, typed arrays.
- Document values
    - `doc`: what belongs to the document and is not a node.
- What is not saved
    - Selection, previews, and scroll; Chapter 38 says who owns them.
- Functions do not serialize
    - The scene registry: a key for each function a node carries (used from Chapter 23 on).
- History with the document
    - The envelope: a scene and its history together.
    - Op factories, `History.restore`, `scene.restoreHistory`.
- Versions
    - The scene's version and its migrations; node upgrades for an app's own data.
- Where bytes go
    - `downloadBlob` and `pickFile`; storage adapters for autosave (the editor frame does this in Chapter 32).
- Static scenes
    - A `*.scene.json` file as fixture or demo data.
- The example
    - Save, Open, and a reload that still undoes.
