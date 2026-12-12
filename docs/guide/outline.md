# The weasel guide: outline

**Status: outline only. No chapter is written yet (2026-12-12).**

This is the plan for a book-length guide to weasel. The guide is for a developer who knows TypeScript and
React and has never seen weasel. It differs from the reference docs (`concepts.md`, `taxonomy.md`,
`extending.md`): each chapter introduces one idea, uses only ideas from earlier chapters, and adds a step to
an example that runs through the whole book.

**The running example** is a small diagram editor, *Boxes*: shapes on a page, connectors between them,
undo, snapping, save and load, and a minimap. Chapter 29 splits it into a composer and a player that is
shipped separately. A chapter that leaves the example (3D, charts) says so and comes back to it afterward.

Each chapter below lists the concepts it introduces, its step in the example, and the existing docs and
demos it draws from (relative to `docs/`; demos are in `apps/site/demos/`).

---

## Part I — A first canvas

### 1. What weasel is
- An engine built around a scene graph, not a widget kit. Packages and their tiers (`base`, `core`,
  `plugin`, `other`), and what core leaves to plugins.
- Composers and players: why the package boundaries fall where they do.
- Not just 2D: one scene graph and one dispatcher serve 2D canvases, 3D hosts, charts, and UI.
- *Example:* none yet. A map of what Boxes will be.

### 2. A scene and a canvas
- `useScene`, nodes (`kind`, `layer`, `pose`, `data`), and `<SceneCanvas>`.
- The default painter: what draws a node when you supply nothing.
- *Example:* three boxes on a canvas, with no interaction.
- *Draws on:* `concepts.md` ("Putting it together"), `InsertDemo`.

### 3. Where things are: poses, world, and view
- A pose is a node's geometry: the rect pose first, then a note that other kinds of pose exist (Chapter 26).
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

## Part II — Changing the scene

### 5. Ops and history
- An op is an invertible mutation: `ops.insert`, `ops.delete`, `ops.setPose`.
- History and undo/redo; batches; why code should change the scene through ops rather than direct writes.
- *Example:* buttons that add and delete boxes, with undo.
- *Draws on:* `concepts.md` ("Op"), `@weasel-js/history`.

### 6. The adapter
- What actions read and write through, and where `<SceneCanvas>` gets one.
- When you would write one by hand.
- *Example:* none; the chapter explains what the canvas has been doing for us.
- *Draws on:* `adapters.md`.

### 7. Selection and groups
- Selection is a transient set of ids; a group is a persistent node. They are not the same thing.
- Selection modes; `group` and `ungroup`.
- *Example:* select boxes in code; group two of them.
- *Draws on:* `taxonomy.md` ("Group vs Selection"), `concepts.md` ("Selection mode").

### 8. Documents and editing sessions
- What the document owns, and what each session over it owns: selection, previews, and scroll.
- *Example:* two views of one Boxes document, each with its own selection.
- *Draws on:* `editing-sessions.md`, `EditingSessionsDemo`.

## Part III — Input

### 9. Gestures
- A gesture is the form input takes (click, drag, wheel, keystroke, drag-rect), not what it does.
- *Example:* log the gestures the canvas sees.
- *Draws on:* `taxonomy.md` ("Gesture model"), `@weasel-js/gestures`.

### 10. Actions
- An action is what the user means to do: move, marquee, resize, insert.
- `InvocationCtx`; ongoing handles; a live preview followed by a commit.
- Keyboard activations are actions too.
- *Example:* move and resize on Boxes, through the actions `features` registers.
- *Draws on:* `concepts.md` ("Action", "Ongoing handle"), `hooks.md` ("Actions and bindings").

### 11. Bindings and the dispatcher
- A binding joins a gesture to an action, and the pair is an interaction.
- How the dispatcher picks a winner: view, tier, specificity, context, then registration order.
- Input scopes; the dispatcher works on any element, not only a canvas.
- *Example:* rebind marquee to Shift+drag; add a custom keybinding.
- *Draws on:* `dispatcher.md`, `taxonomy.md` ("Interaction").

### 12. Tools
- A tool is a declarative shell: it lists bindings and handles nothing itself.
- The hand tool, the rect tool, and the polygon tool, in that order. `ToolSet`s; `features` and presets.
- Overriding what a tool creates through the `insert` dep, not the tool.
- *Example:* a tool palette for Boxes, with a box tool and a hand tool.
- *Draws on:* `useHandTool.ts`, `useRectTool.ts`, `usePolygonTool.tsx`, `extending.md` ("Mounting tools
  outside `<SceneCanvas>`").

### 13. Picking, affordances, and cursors
- What is under the pointer; handles as affordances; hover cursors that predict where a drag goes.
- *Example:* resize handles and correct cursors on Boxes.
- *Draws on:* `concepts.md` ("Picking", "Affordance", "Hover cursors predict the drag route").

### 14. Snapping and guides
- Snap sources, the resolver, and actions that snap.
- *Example:* Boxes snaps to the grid and to other boxes, with alignment guides.
- *Draws on:* `snapping.md`, `AlignmentGuidesDemo`, `@weasel-js/guides`.

## Part IV — Building an editor

### 15. Paths
- Path nodes, compound paths, path operations, and `path-tools`.
- *Example:* connectors between boxes, which the user can reshape.
- *Draws on:* `path-operations.md`, `CompoundPathsDemo`, `BooleanOpsDemo`.

### 16. Text
- `text`, `text-shaping`, `bidi`, and `font`: layout, shaping, and the outline tier.
- *Example:* editable labels on boxes.
- *Draws on:* `@weasel-js/text`, `@weasel-js/text-tools`, `BidiDemo`.

### 17. The editor around the canvas
- The `ui` kit, menus and context menus, modes, and prefs (`prefs`, `prefs-schema`, `prefs-editor`).
- Panels that can be resized; theme tokens.
- *Example:* Boxes gets a menu bar, a properties panel, and saved preferences.
- *Draws on:* `packages/ui/docs/concepts.md`, `conventions.md`, `ContextMenuDemo`.

### 18. Saving, loading, and export
- `scene.toJSON()` and `loadScene()`; the function registry; static `*.scene.json` files.
- Exporting to SVG, PDF, and raster images (`export`, `svg`, `pdf`).
- *Example:* Boxes saves to a file, reopens it, and exports SVG.
- *Draws on:* `scene-serialization.md`, `ExportDemo`.

## Part V — Scaling up

### 19. Big scenes
- The visibility index, level of detail, tiled layers, and streaming scenes.
- *Example:* a generated Boxes document with 50,000 boxes.
- *Draws on:* `concepts.md` ("Visibility index", "Level of detail", "Tiled layers", "Streaming scenes"),
  `PERF.md`.

### 20. More than one view
- `<SceneViewCanvas>`, `<MinimapCanvas>`, and parallax.
- *Example:* the Boxes minimap.
- *Draws on:* `concepts.md` ("Detached views"), `CanvasViewDemo`.

### 21. The renderer
- The renderer pass, batching, custom shaders, and headless rendering to pixels.
- *Example:* a thumbnail of the document rendered without a canvas on screen.
- *Draws on:* `docs/traps/rendering.md`, `CustomShaderDemo`, `@weasel-js/headless`.

## Part VI — Motion

### 22. Time and animation
- Clocks; blits as the timing kernel; `animator`'s start, cancel, and replace API.
- Animation targets and pose overrides; element targets and the compositor.
- *Example:* boxes animate into place when the document loads.
- *Draws on:* `blits-seam.md`, `concepts.md` ("Animation target", "Pose override"), `AnimatorDemo`,
  `ClockDemo`.

### 23. Rigs, clips, replay, and simulation
- Rigs and skins; clips; recording and replaying input; physics.
- *Example:* replay an editing session in Boxes.
- *Draws on:* `concepts.md` ("Rig and skin", "Clip"), `ClipDemo`, `@weasel-js/replay`.

## Part VII — Beyond the page

### 24. 3D
- kernel3d: a `Pose3` in core's scene, the same dispatcher driven by screen points, and rays built from
  each camera. What carries over from the earlier chapters unchanged.
- *Example:* leaves Boxes; one 3D scene, picked and dragged.
- *Draws on:* `docs/superpowers/specs/2026-08-22-3d-kernel-design.md`, `@weasel-js/geom/3d`.

### 25. Charts and diagrams
- `scale`, `plot`, `d3`, `diagram`, `diagram-elk`, and `diagram-formats`; automatic layout.
- *Example:* Boxes gets automatic layout through `diagram-elk`.
- *Draws on:* the `Diagram*Demo` files, `apps/chart`.

## Part VIII — Extending the engine

### 26. Extension units
- Custom node kinds, non-rect poses (`PoseDescriptor`), derived geometry, custom layers, custom actions,
  and custom gesture behaviors.
- *Example:* a new "sticky note" node kind with its own pose.
- *Draws on:* `extending.md`.

### 27. Registries
- Fonts, tools, ops, op factories, scene function fields, and actions: the scope and lifetime of each.
- *Draws on:* `concepts.md` ("System registries").

### 28. Devtools
- Publishing canvases to the devtools panel, and reading the dispatcher's routing decisions.
- *Draws on:* `devtools.md`, `DevtoolsDemo`.

### 29. Composer and player
- Splitting an app along package lines: what a player needs and what it must not pull in.
- *Example:* Boxes becomes an editor plus a read-only viewer, and the viewer's bundle is measured.

## Part IX — Case studies

Each chapter here walks through a real app built on weasel. It covers the decisions that shaped the app,
what the app took from the engine, what it built for itself, and what it would do differently. The apps
were chosen to differ from each other on the axes in this table:

| App | Authoring or playback | Source of content | Units and output | Engine surface it leans on |
|---|---|---|---|---|
| WeaselDraw | Full authoring | A document the user draws | Page in points; SVG and PDF | Nearly all of it |
| WeaselChart | Mostly playback | Data | Screen; export | `scale`, `plot`, `diagram` |
| lbx-editor | Authoring in a fixed domain | An outside file format (`.lbx`) | Real millimeters; a physical printer | Scene, tools, text, from npm |
| tracey | Playback only, baked at build time | An SVG file | A runtime with no dependencies, or CSS alone | `geom` and `svg` at build time, blits at runtime |
| skulkr's dashboard | Read-only and live | A server's event stream | Screen | `ui`, treemap and timeline components |

### 30. WeaselDraw: a general vector editor
- Which presets and features it takes whole, and where it overrides a dep instead of writing a tool.
- How documents persist, how commands reach both menus and keybindings, and how prefs are laid out.
- What stayed in draw rather than moving into the engine, and why.
- *Draws on:* `apps/draw`, the "What stayed in draw" section of `retained.md`.

### 31. WeaselChart: data in, marks out
- Where a chart's model ends and the scene begins; scales and axes that return geometry rather than `{x, y}`.
- Automatic layout, and what a user may still move by hand.
- *Draws on:* `apps/chart`, `@weasel-js/plot`, `@weasel-js/scale`.

### 32. lbx-editor: an editor for someone else's file format
- Mapping an outside format onto nodes and poses, and round-tripping it without loss.
- Working in physical units; printing over WebUSB.
- Consuming weasel from npm at a pinned version, rather than from a local checkout.
- *Draws on:* `~/src/lbx-editor`.

### 33. tracey: a player with nothing to install
- Doing the geometry at build time so the runtime ships none of weasel.
- Three outputs from one trace: its own runtime, a blits patch, and CSS keyframes.
- The clearest example of the composer and player split from Chapter 29.
- *Draws on:* `~/src/tracey`.

### 34. skulkr's dashboard: live data with no document
- An app made of weasel's UI kit, with no canvas document: treemaps, lanes, and charts fed by a server.
- Preferences, panels that can be resized, and keeping the frame rate steady while data streams in.
- *Draws on:* `~/src/skulkr/dashboard`.

## Appendices

- **A. Glossary**, generated from `taxonomy.md` so it cannot drift from it.
- **B. Package map**: every package, its tier, and the chapter that introduces it.
- **C. Conventions**: naming, tokens, and appearance props (`conventions.md`).

---

## Open questions

- **Where the guide lives:** Markdown in `docs/guide/`, or pages on the site with the running example
  embedded in each chapter. The site would let each step of Boxes run in place.
- **Whether the example code is tested:** each chapter's step of Boxes as a file the suite builds, so the
  book breaks when the API changes rather than going stale without notice.
- **Which case studies:** none of the five above is a 3D app or a game. Candidates for a sixth are agnew
  (3D line art) and collego (nested rectangles in millimeters with a snap grid on each axis). Case studies
  of apps outside this repo also go stale faster, since nothing here tests them.
