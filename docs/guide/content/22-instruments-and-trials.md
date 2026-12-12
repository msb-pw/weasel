# 22. Instruments and trials

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    Draws on: `packages/labkit/README.md`, `packages/labkit/docs/guides/1-recipes.md`.

- Labs, instruments, and trials
    - `@weasel-js/labkit`: a lab hosts instruments; each open instrument gets a trial, one tile of the workspace.
- A trial's chrome
    - Control panel, toolbar, sidebar, snapshots, and persistence.
- The control panel
    - `ControlPanel` over a prefs schema; sliders that catch on the values that mean something.
- Undo in a lab
    - Every control edit is an undo step, and a drag on one slider is one step (`undo: {}`).
- The example
    - A lab for tuning Boxes' snapping: threshold, guide color, and which sources are on.
