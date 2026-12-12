# The weasel guide: outline

**Status: Chapter 1 is drafted (`01-what-weasel-is.md`); no other chapter is written yet (2026-12-12).**

This is the plan for a book-length guide to weasel. The guide is for a developer who knows TypeScript and
React, knows at least the basics of computer graphics (coordinate spaces and transforms, paths and Bézier
curves, how a frame gets drawn), and has never seen weasel. It leans on that graphics knowledge rather than
teaching it, and says so where a chapter assumes more. It differs from the reference docs (`concepts.md`, `taxonomy.md`,
`extending.md`): each chapter introduces one idea, uses only ideas from earlier chapters, and adds a step to
an example that runs through the whole book.

**The running example** is a diagram editor, *Boxes*, that starts as three rectangles and converges on
WeaselChart (`apps/chart`): its last step *is* `apps/chart`, read in Chapter 36 (decided 2026-12-12, literal
convergence, to be cut back later if it costs too much). Boxes gains shapes on a page, connectors, undo,
snapping, save and load, and a minimap; Chapter 34 splits it into a composer and a player that is shipped
separately. Chapter 29 (3D) leaves the example, says so, and comes back to it afterward.

**The source leads and the book follows (2026-12-12).** WeaselChart changes for its own reasons, never to
fit a chapter; when it changes, the chapters and Boxes' steps are updated to stay current with it. So a step
planned here that WeaselChart doesn't have is taught with a side example off the Boxes line, unless the app
gains that feature on its own. As of 2026-12-12 these are: two views of one document (11), the minimap (25),
animating in on load (27), session replay (28), ELK layout (30), and a read-only viewer (34).

Each chapter below lists the concepts it introduces, its step in the example, and the existing docs and
demos it draws from (relative to `docs/`; demos are in `apps/site/demos/`).

---

## Part I — A first canvas

### 1. What weasel is
- An engine built around a scene graph, not a widget kit. Packages and their tiers (`base`, `core`,
  `plugin`, `other`), and what core leaves to plugins.
- Also a wide base of smaller packages designed to feed the main engine while remaining somewhat severable, including a full React UI framework.
- Composers and players: why the package boundaries fall where they do.
- Not just 2D: one scene graph and one dispatcher serve 2D canvases, 3D hosts, charts, and UI.
- *Example:* none yet. A map of what Boxes will be.

### 2. A scene and a canvas
- `useScene`, nodes (`kind`, `layer`, `pose`, `data`), and `<SceneCanvas>`.
- The default painter: what draws a node when you supply nothing.
- *Example:* three boxes on a canvas, with no interaction.
- *Draws on:* `concepts.md` ("Putting it together"), `InsertDemo`.

### 3. Where things are: poses, world, and view
- A pose is a node's geometry: the rect pose first, then a note that other kinds of pose exist (Chapter 31).
- World space and screen space; the view transform; `setView`, `getView`, and `subscribeView`.
- Workspace, canvas, page, and scene: four words that mean four different things.
- *Example:* a page with paper size, and panning and zooming done in code.
- *Draws on:* `concepts.md` ("Pose", "Page"), the Terminology section of `CLAUDE.md`.

### 4. Painting
- `drawOne` returns draw commands; it never touches a 2D context.
- Painting runs separately from React rendering: `requestRedraw`, frame loops, `useVisibleRaf`.
- Layers and slots: the scene layer, a grid layer, and drawing order.
- Paints and strokes (`paint`, `stroke`, `paint-kinds`).
- *Example:* boxes get fill, stroke, and a label; a grid goes behind them.
- *Draws on:* `concepts.md` ("Paint and render are separate", "Layer"), `docs/traps/rendering.md`.

## Part II — Changes, history, and persistence

Everything that changes a document goes through one pipeline: an action decides what to do, ops make the
change, history records it, and the result can be saved and loaded again. This part follows that pipeline.

### 5. Ops
- An op is an invertible mutation: `ops.insert`, `ops.delete`, `ops.setPose`.
- Why code changes the scene through ops rather than by writing to it directly.
- *Example:* buttons that add and delete boxes.
- *Draws on:* `concepts.md` ("Op").

### 6. History and undo
- `@weasel-js/history`: undo and redo, batches that undo as one step, and recording ops.
- What an undo restores besides the document, such as the selection at the time.
- Saving history with the document and restoring it (`History.restore()`, `scene.restoreHistory()`).
- *Example:* undo and redo in Boxes, with a burst of edits undone as one step.
- *Draws on:* `@weasel-js/history`, `concepts.md` ("System registries": ops and op factories).

### 7. Selection and groups
- Selection is a transient set of ids; a group is a persistent node. They are not the same thing.
- Selection modes; `group` and `ungroup`.
- *Example:* select boxes in code; group two of them.
- *Draws on:* `taxonomy.md` ("Group vs Selection"), `concepts.md` ("Selection mode").

### 8. Actions
- An action is what the user means to do: move, resize, insert, delete. It runs the same way whether a
  button, a menu, a key, or a drag starts it; Part III binds input to it.
- `InvocationCtx`, and actions that finish at once. Actions that run over a drag come in Chapter 13.
- Defining an action, and the actions `features` registers.
- *Example:* delete, duplicate, and group in Boxes as actions run from buttons, each undoable.
- *Draws on:* `concepts.md` ("Action"), `hooks.md` ("Actions and bindings"),
  `extending.md` ("Custom actions").

### 9. Saving, loading, and export
- `scene.toJSON()` and `loadScene()`; the function registry; static `*.scene.json` files.
- Exporting to SVG, PDF, and raster images (`export`, `svg`, `pdf`).
- *Example:* Boxes saves to a file, reopens it with its undo history, and exports SVG.
- *Draws on:* `scene-serialization.md`, `ExportDemo`.

### 10. The adapter
- What actions read and write through, and where `<SceneCanvas>` gets one.
- When you would write one by hand.
- *Example:* none; the chapter explains what the canvas has been doing for us.
- *Draws on:* `adapters.md`.

### 11. Documents and editing sessions
- What the document owns, and what each session over it owns: selection, previews, and scroll; whose
  selection an undo restores.
- *Example:* two views of one Boxes document, each with its own selection.
- *Draws on:* `editing-sessions.md`, `EditingSessionsDemo`.

## Part III — Input

### 12. Gestures
- A gesture is the form input takes (click, drag, wheel, keystroke, drag-rect), not what it does.
- *Example:* log the gestures the canvas sees.
- *Draws on:* `taxonomy.md` ("Gesture model"), `@weasel-js/gestures`.

### 13. Bindings and the dispatcher
- A binding joins a gesture to an action from Chapter 8, and the pair is an interaction.
- Keyboard activations are bindings to actions too.
- Ongoing actions: a drag holds an ongoing handle, shows a live preview, and commits once as one undo step.
- How the dispatcher picks a winner: view, tier, specificity, context, then registration order.
- Input scopes; the dispatcher works on any element, not only a canvas.
- *Example:* move and resize on Boxes by dragging; rebind marquee to Shift+drag; add a keybinding.
- *Draws on:* `dispatcher.md`, `taxonomy.md` ("Interaction"), `concepts.md` ("Ongoing handle").

### 14. Tools
- A tool is a declarative shell: it lists bindings and handles nothing itself.
- The hand tool, the rect tool, and the polygon tool, in that order. `ToolSet`s; `features` and presets.
- Overriding what a tool creates through the `insert` dep, not the tool.
- *Example:* a tool palette for Boxes, with a box tool and a hand tool.
- *Draws on:* `useHandTool.ts`, `useRectTool.ts`, `usePolygonTool.tsx`, `extending.md` ("Mounting tools
  outside `<SceneCanvas>`").

### 15. Picking, affordances, and cursors
- What is under the pointer; handles as affordances; hover cursors that predict where a drag goes.
- *Example:* resize handles and correct cursors on Boxes.
- *Draws on:* `concepts.md` ("Picking", "Affordance", "Hover cursors predict the drag route").

### 16. Snapping and guides
- Snap sources, the resolver, and actions that snap.
- *Example:* Boxes snaps to the grid and to other boxes, with alignment guides.
- *Draws on:* `snapping.md`, `AlignmentGuidesDemo`, `@weasel-js/guides`.

## Part IV — Preferences and parameters

Every setting in weasel, whether a user preference, a tool's option, an action's parameter, or a lab's
control, is described by one kind of schema. Learning it once pays off in every later part.

### 17. Schemas and stores
- A prefs schema: groups of typed leaves with names, defaults, ranges, units, and hints for drawing
  them; the `pref` builders (`@weasel-js/prefs-schema`, which has no store and no React).
- A store that keeps values for a schema (`openPrefs`), its storage, and repairing a stored value
  that no longer fits its leaf.
- Conditions, tags, and scoped prefs: a value kept separately per document, layout, or mode.
- Prefs as CSS custom properties (`prefsCss`), so a stylesheet can follow a setting.
- *Example:* Boxes gets preferences for grid spacing, snapping, and theme, kept across reloads.
- *Draws on:* `packages/prefs/README.md`, `packages/prefs-schema/README.md`.

### 18. One schema, every settings surface
- An action's `params` is a prefs group, so the panel for the last operation draws its levers with
  no code of its own.
- The surfaces that draw a schema: the `Prefs` pane and labkit's `ControlPanel`. `PropertyPanel` is the
  same family laid out by hand, and shares their label styles.
- Building and previewing a schema by hand in `@weasel-js/prefs-editor`.
- *Example:* the box tool's corner radius becomes a parameter the user can change after drawing.
- *Draws on:* `packages/routing/src/interactions/actions/defineAction.ts`, `conventions.md` ("Panel labels").

## Part V — Building an editor

### 19. Paths
- Path nodes, compound paths, path operations, and `path-tools`.
- *Example:* connectors between boxes, which the user can reshape.
- *Draws on:* `path-operations.md`, `CompoundPathsDemo`, `BooleanOpsDemo`.

### 20. Text
- `text`, `text-shaping`, `bidi`, and `font`: layout, shaping, and the outline tier.
- *Example:* editable labels on boxes.
- *Draws on:* `@weasel-js/text`, `@weasel-js/text-tools`, `BidiDemo`.

### 21. The editor package
- `@weasel-js/editor`: `EditorShell`, command keys that work before any canvas is pressed, the menu bar,
  topbar, and preferences dialog; a document of several pages, fitting the view to a page, paper and grid.
- Under it: the `ui` kit, menus and context menus, and modes; panels that can be resized; theme tokens.
  Its preferences dialog draws the schema from Chapter 17.
- *Example:* Boxes moves into an `EditorShell`, as WeaselChart is built, and gets a menu bar, a properties
  panel, and a preferences dialog.
- *Draws on:* `packages/editor/README.md`, `packages/ui/docs/concepts.md`, `conventions.md`, `ContextMenuDemo`.

## Part VI — Labs

A lab is a page where you change parameters and watch something redraw. It is the other common shape of
weasel app besides an editor, and many of the engine's own features were tuned in one.

### 22. Instruments and trials
- `@weasel-js/labkit`: a lab hosts instruments; each open instrument gets a trial, one tile of the
  workspace, with a control panel, toolbar, sidebar, snapshots, and persistence around it.
- `ControlPanel` over a prefs schema (Chapter 17); sliders that catch on the values that mean something.
- Undo and redo: every control edit is an undo step, and a drag on one slider is one step (`undo: {}`).
- *Example:* a lab for tuning Boxes' snapping: threshold, guide color, and which sources are on.
- *Draws on:* `packages/labkit/README.md`, `packages/labkit/docs/guides/1-recipes.md`.

### 23. Labs with more than one page, and drawing on a picture
- `<Lab pages={...}>`: one page list every page reads, switched from the title.
- State outside the trial (a context, the URL) joining undo through `useTrialHistory`.
- Annotations: letting users draw on an instrument's picture, and exporting it with the marks.
- *Example:* a second page in the snapping lab that compares two settings side by side.
- *Draws on:* `1-recipes.md` ("Annotations", "Chrome"), segmento's `apps/lab/src/pages.ts`.

## Part VII — Scaling up

### 24. Big scenes
- The visibility index, level of detail, tiled layers, and streaming scenes.
- *Example:* a generated Boxes document with 50,000 boxes.
- *Draws on:* `concepts.md` ("Visibility index", "Level of detail", "Tiled layers", "Streaming scenes"),
  `PERF.md`.

### 25. More than one view
- `<SceneViewCanvas>`, `<MinimapCanvas>`, and parallax.
- *Example:* the Boxes minimap.
- *Draws on:* `concepts.md` ("Detached views"), `CanvasViewDemo`.

### 26. The renderer
- The renderer pass, batching, custom shaders, and headless rendering to pixels.
- *Example:* a thumbnail of the document rendered without a canvas on screen.
- *Draws on:* `docs/traps/rendering.md`, `CustomShaderDemo`, `@weasel-js/headless`.

## Part VIII — Motion

### 27. Time and animation
- Clocks; blits as the timing kernel; `animator`'s start, cancel, and replace API.
- Animation targets and pose overrides; element targets and the compositor.
- *Example:* boxes animate into place when the document loads.
- *Draws on:* `blits-seam.md`, `concepts.md` ("Animation target", "Pose override"), `AnimatorDemo`,
  `ClockDemo`.

### 28. Rigs, clips, replay, and simulation
- Rigs and skins; clips; recording and replaying input; physics.
- *Example:* replay an editing session in Boxes.
- *Draws on:* `concepts.md` ("Rig and skin", "Clip"), `ClipDemo`, `@weasel-js/replay`.

## Part IX — Beyond the page

### 29. 3D
- kernel3d: a `Pose3` in core's scene, the same dispatcher driven by screen points, and rays built from
  each camera. What carries over from the earlier chapters unchanged.
- *Example:* leaves Boxes; one 3D scene, picked and dragged.
- *Draws on:* `docs/superpowers/specs/2026-08-22-3d-kernel-design.md`, `@weasel-js/geom/3d`.

### 30. Charts and diagrams
- `scale`, `plot`, `d3`, `diagram`, `diagram-elk`, and `diagram-formats`; automatic layout.
- *Example:* Boxes swaps its hand-built boxes and connectors for `diagram`'s stencils, ports, and connectors,
  gets automatic layout, and gains a `plot` chart as a node. Teaches "the package that does what you built";
  may need to split in two.
- *Draws on:* the `Diagram*Demo` files, `apps/chart`.

## Part X — Extending the engine

### 31. Extension units
- Custom node kinds, non-rect poses (`PoseDescriptor`), derived geometry, custom layers, custom actions,
  and custom gesture behaviors.
- *Example:* a new "sticky note" node kind with its own pose.
- *Draws on:* `extending.md`.

### 32. Registries
- Fonts, tools, ops, op factories, scene function fields, and actions: the scope and lifetime of each.
- *Draws on:* `concepts.md` ("System registries").

### 33. Devtools
- Publishing canvases to the devtools panel, and reading the dispatcher's routing decisions.
- *Draws on:* `devtools.md`, `DevtoolsDemo`.

### 34. Composer and player
- Splitting an app along package lines: what a player needs and what it must not pull in.
- *Example:* Boxes becomes an editor plus a read-only viewer, and the viewer's bundle is measured.

## Part XI — Case studies

Each chapter here walks through a real app built on weasel. It covers the decisions that shaped the app,
what the app took from the engine, what it built for itself, and what it would do differently. The apps
were chosen to differ from each other: two editors, two labs, and three other shapes. This table compares them:

| App | Authoring or playback | Source of content | Units and output | Engine surface it leans on |
|---|---|---|---|---|
| WeaselDraw | Full authoring | A document the user draws | Page in points; SVG and PDF | Nearly all of it |
| WeaselChart | Full authoring; where Boxes ends up | A diagram the user draws, with charts in it | Pages; SVG, PNG, PDF, and diagram formats such as draw.io and DOT | `editor`, `diagram`, `diagram-formats`, `plot` |
| segmento's lab | A lab tuning an algorithm | A font and a glyph set | Screen; exported designs | `labkit` pages, `font`, `geom` |
| agnew's lab | A lab for art | Parameters | Screen; saved pieces | `labkit`, 3D drawing |
| lbx-editor | Authoring in a fixed domain | An outside file format (`.lbx`) | Real millimeters; a physical printer | Scene, tools, text, from npm |
| tracey | Playback only, baked at build time | An SVG file | A runtime with no dependencies, or CSS alone | `geom` and `svg` at build time, blits at runtime |
| skulkr's dashboard | Read-only and live | A server's event stream | Screen | `ui`, treemap and timeline components |

### Editors

Both are built on `@weasel-js/editor`.

### 35. WeaselDraw: a general vector editor
- Which presets and features it takes whole, and where it overrides a dep instead of writing a tool.
- How documents persist, how commands reach both menus and keybindings, and how prefs are laid out.
- What stayed in draw rather than moving into the engine, and why.
- *Draws on:* `apps/draw`, the "What stayed in draw" section of `retained.md`.

### 36. WeaselChart: where Boxes ends up
- The last step of Boxes is `apps/chart` itself; this chapter reads it rather than extending it.
- What it has beyond the earlier steps: stencils and sequence diagrams, pages, themes, import and export
  (including draw.io), and a second mode for pipelines with its own document and audio.
- Where a chart's model ends and the scene begins: `plot` marks that keep their data, inside a diagram.
- *Draws on:* `apps/chart`, `@weasel-js/diagram`, `@weasel-js/plot`.

### Labs

### 37. segmento: a lab for tuning an algorithm
- Turning an algorithm's levers into a control panel, and deciding which ones a user sees.
- Several pages over one design, each showing a different step of the pipeline.
- Undo across controls and state kept outside the trial; saving a trial to a file.
- *Draws on:* `~/src/segmento/apps/lab`, its README's table of steps and levers.

### 38. agnew: a lab for making art
- A lab as the finished product rather than a tool for tuning something else.
- Drawing 3D line art inside a trial; saving and reopening pieces; a loupe for inspecting detail.
- *Draws on:* `~/src/agnew/apps/lab`.

### Other shapes

### 39. lbx-editor: an editor for someone else's file format
- Mapping an outside format onto nodes and poses, and round-tripping it without loss.
- Working in physical units; printing over WebUSB.
- Consuming weasel from npm at a pinned version, rather than from a local checkout.
- *Draws on:* `~/src/lbx-editor`.

### 40. tracey: a player with nothing to install
- Doing the geometry at build time so the runtime ships none of weasel.
- Three outputs from one trace: its own runtime, a blits patch, and CSS keyframes.
- The clearest example of the composer and player split from Chapter 34.
- *Draws on:* `~/src/tracey`.

### 41. skulkr's dashboard: live data with no document
- An app made of weasel's UI kit, with no canvas document: treemaps, lanes, and charts fed by a server.
- Preferences, panels that can be resized, and keeping the frame rate steady while data streams in.
- *Draws on:* `~/src/skulkr/dashboard`.

## Appendices

- **A. Glossary**, generated from `taxonomy.md` so it cannot drift from it.
- **B. Package map**: every package, its tier, and the chapter that introduces it.
- **C. Conventions**: naming, tokens, and appearance props (`conventions.md`).

---

## Open questions

- **Whether the example code is tested, and where it lives:** each chapter's step of Boxes as a file the
  suite builds, so the book breaks when the API changes rather than going stale without notice. The last
  step is `apps/chart`, which the suite already tests.
- **Which case studies:** none of them is a game. collego (nested rectangles in millimeters with a snap grid
  on each axis) is a candidate for another editor. Case studies of apps outside this repo go stale faster,
  since nothing here tests them.
