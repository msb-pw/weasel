# 33. Instruments and trials

!!! warning "Not written yet"
    This chapter is an outline to fill in: each item below is a part of it, with what that part will cover. The
    [guide's outline](outline.md) places the chapter in the book.

    A lab runs an instrument over a config; a trial is one run. Capabilities add a canvas, a clock, undo, and
    layers.

    The example: A lab that tunes Boxes' connector routing.

    Reference: the [ontology](ontology.md), [§13.2](ontology.md#132-labs-labkit). Also draws on:
    `packages/labkit/README.md`, `apps/site/demos` (path labs), `~/src/x-pcb/apps/lab/src/history.ts`.

- A lab, an instrument, a trial
    - `defineInstrument` and `<Lab>`.
- Config
    - `f.schema`: the same schemas as Chapter 20; the control panel.
    - Auto fields.
- Capabilities
    - `canvas`, `stage`, `layers`, `clock`, `job`, `tools`, `undo`, and what each gives the instrument.
- Undo
    - Every control edit a step; state outside the trial.
- Persistence
    - `storageKey`; snapshots; clone and reset.
- A scene in a trial
    - `<TrialSceneCanvas>` and `useTrialScene`.
- Camera gestures
    - What the lab's camera takes and what reaches the page.
- The example
    - Levers for routing, and a picture that redraws.
