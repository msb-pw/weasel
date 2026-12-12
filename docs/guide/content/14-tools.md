# 14. Tools

!!! warning "Not written yet"
    This chapter is an outline to fill in. Each section says what it will cover; the [guide's outline](outline.md)
    places the chapter in the book.

    Draws on: `useHandTool.ts`, `useRectTool.ts`, `usePolygonTool.tsx`, `extending.md` ("Mounting tools outside `<SceneCanvas>`").

## A tool is a declarative shell

*To write:* It lists bindings and handles nothing itself.

## The hand tool

*To write:* The smallest tool: one binding to `viewport.dragPan`.

## The rect tool

*To write:* A tool that creates nodes: a drag bound to `insert`.

## The polygon tool

*To write:* Thunked binding params, and actions a tool owns through `ToolDef.actions`.

## Tool sets and presets

*To write:* `ToolSet`s, `features`, and presets.

## Changing what a tool creates

*To write:* Overriding the `insert` dep rather than the tool.

## The example

*To write:* A tool palette for Boxes, with a box tool and a hand tool.
