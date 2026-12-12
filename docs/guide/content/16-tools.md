# 16. Tools

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A tool is a declarative shell: a list of bindings that are live while it is active or its key is held.

    The example: A tool palette for Boxes with a select tool, a box tool, and a hand tool held on Space.

    Reference: the [ontology](ontology.md), [§5.12](ontology.md#512-tools) and
    [§6.6](ontology.md#66-making-shapes-editing). Also draws on: `useHandTool.ts`, `useRectTool.ts`,
    `usePolygonTool.tsx`, `ToolReflectionDemo`.

- What a tool is
    - Bindings and nothing else; the dispatcher owns the gesture and the action owns the work.
- The hand tool
    - One binding to `viewport.dragPan`, with thunked params.
- A tool that makes things
    - The rect tool: a drag bound to `insert`; the `insert` dep mints the node.
    - Changing what it makes: a node factory, or sourcing the dep.
- A tool with state
    - The polygon tool: thunked params, and actions the tool owns (`ToolDef.actions`).
    - Why a tool hook never calls `useAction`.
- The active tool
    - `useTools`; activation keys (`tool.activate`) and held tools (`tool.offhand`).
    - A canvas with no active tool.
- Cursors, briefly
    - `Tool.cursor`; Chapter 18 has the rest.
- Tool options
    - Per-tool values; Chapter 21 draws them.
- Tool sets and a palette
    - `ToolSet`s; `ToolPalette` from the UI kit.
- The example
    - Select, box, and hand tools in a palette.
