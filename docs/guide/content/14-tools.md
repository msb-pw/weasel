# 14. Tools

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `useHandTool.ts`, `useRectTool.ts`, `usePolygonTool.tsx`, `extending.md` ("Mounting tools outside `<SceneCanvas>`").

- A tool is a declarative shell
    - It lists bindings and handles nothing itself.
- The hand tool
    - The smallest tool: one binding to `viewport.dragPan`.
- The rect tool
    - A tool that creates nodes: a drag bound to `insert`.
- The polygon tool
    - Thunked binding params, and actions a tool owns through `ToolDef.actions`.
- Tool sets and presets
    - `ToolSet`s, `features`, and presets.
- Changing what a tool creates
    - Overriding the `insert` dep rather than the tool.
- The example
    - A tool palette for Boxes, with a box tool and a hand tool.
