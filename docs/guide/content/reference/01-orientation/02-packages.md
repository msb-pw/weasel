# 1.2 Packages

weasel is many packages under one scope. This page says how they divide: the tiers, what earns a package,
how a package's entry points are laid out, and which packages an app installs itself. It ends with the map of
every package.

What each package does is the subject of the section the map names for it. What weasel is as a whole is
[§1.1](01-what-weasel-is.md), and how a release moves the packages is [§1.5](05-versions-and-releases.md). The
guide teaches this in [Chapter 1](../../01-what-weasel-is.md) and splits an app along the package lines in
[Chapter 51](../../51-composer-and-player.md).

## One scope, one version

Every package is `@weasel-js/<name>`, and all of them are released together at one version: the changesets
`fixed` group in `.changeset/config.json` names every package, so a release moves them all to the same number
whether or not they changed. `npm run check:lockstep` fails on a publishable package missing from that group
or on a version that has drifted.

## Tiers

Each manifest declares a tier as `weasel.tier`.

| Tier | What it means | Held to |
|---|---|---|
| `core` | `@weasel-js/core` alone: the scene graph, the canvas, the view, and the action pipeline. | Only core may say it. |
| `base` | A package core depends on, directly or not. | The dependency graph decides it. The manifest repeats it so that core taking on a new dependency is a change someone sees. |
| `plugin` | High-level functionality a canvas takes in through its extension points: layers, tools, actions, and deps from core, and effects and draw commands from the renderer. | It must reach `core` or `renderer`. Reaching one does not make a package a plugin. |
| `other` | The rest: hosts, app frames, file formats, tooling, and libraries that stand beside the engine. | Nothing. One that reaches core not at all is standalone, which is a fact about the graph and is not declared. |

`npm run check:tiers` fails when a tier is missing or disagrees with the graph. `npm run graph:packages` draws
the graph: core and everything under it, everything above it, and all of it at once.

A `base` package is built to feed core, and most do their job without it: `geom` is a geometry kernel, `history`
an undo engine with no React and no DOM, `renderer` a renderer of draw commands that knows nothing of a
scene.

## What earns a package

A package is one of two things:

- **Functionality that does not need the rest of weasel**: `geom`, `paint`, `stroke`, `renderer`.
- **An obviously well-defined functional area**: `minimap`, `parallax`, `diagram`.

Code that needs core and is neither stays in core. The aim is a smaller core, but not a cluttered package
list.

**A tool lives in the package that owns the action it binds.** A tool is a declarative shell over an action,
so it leaves core only with its whole action family, and only into a package that qualifies above. A package
that ships tools also ships `ToolSet`s naming them (editing's `SHAPE_TOOLS`, path-tools' `RESHAPE_TOOLS`) and
a hook that builds them all (`usePathToolsTools`).

## Composer and player

Package lines are drawn for two consumers at once. A *composer* is a full authoring app (an editor, a
timeline, a level builder) that takes in most of weasel. A *player* is a distributable for what the composer
makes, and it ships only the runtime pieces.

So the lines fall where a player would cut: playing, rendering, or loading a document never pulls in
authoring (editing, tools, chrome, prefs, devtools). A feature with a runtime half and an authoring half puts
them in separate packages or separate subpaths, never one barrel.

## Entry points

| Kind of entry | What it promises | Examples |
|---|---|---|
| The root entry | The package's main surface. In a package with a `/react` entry, the root has no React. | `@weasel-js/animator`, `@weasel-js/clock`, `@weasel-js/prefs` |
| `/react` | The hooks and providers over the root's model. | `animator/react`, `clock/react`, `icons/react`, `modes/react`, `prefs/react`, `simulation/react`, `theme/react` |
| `/presets` | A package's ready-made `FeaturePreset`s under their short names, read through a namespace import. | `core/presets`, `editing/presets`, `path-tools/presets`, `text-tools/presets` |
| A subpath with an optional peer | A part that needs a dependency the rest of the package does not. | `geom/booleans` (`polygon-clipping`), `geom/tessellate` (`earcut`) |
| A subpath that is a smaller program | A part that runs where the whole package cannot. | `core/math` and `core/json` (no React, no DOM), `diagram/layout` (a server-side layout), `font/metrics`, `pdf/export` (the half that reads a scene) |
| `core/ops` | The op builders (`ops.insert`, `ops.setPose`, …). | |
| `core/engine` | The part of core's main entry a host of any dimension binds, re-exported from the modules that declare it. kernel3d imports from here. | |
| `/icons` | A package's glyph table, apart from its code. | `core/icons`, `editing/icons`, `path-tools/icons` |
| `/test-seams` | Test-only reset hooks. Not for app code. | `core/test-seams`, `font/test-seams` |
| A stylesheet | The CSS a package's components need. | `core/style.css`, `ui/style.css`, `labkit/styles.css`, `theme/tokens.css` |

The entries that promise no React are listed in `scripts/react-free-entries.mjs`, each with why it exists.
`npm run check:react-free` walks each one's built module closure, and `npm run check:needs` typechecks its
source with no React types, and with no `lib.dom` unless the entry is marked as needing a browser.

## Peers

**A package that draws takes core as a peer, and the app installs one copy.** Core keeps its content
handlers, paint kinds, node painters, and markers in module-global registries. With two copies of core on a
page, anything registered through one is invisible to the other, and the result is a blank canvas with no
error. The map's "Weasel peers" column says which packages each one expects the app to install: core for
most, and beside it whichever of `font`, `geom`, `animator`, `editing`, and `text-tools` the package builds on.

`react` is a peer wherever it is needed, and optional in a package whose root entry runs without it.

`@weasel-js/registry` is the exception in the other direction. A package that depends on no other weasel
package (`geom`, `paint`, `audio`) inlines the parts of registry it uses at build time, so its manifest keeps
no weasel dependency. That is safe because registry's code holds no state two copies would have to share. The
one exception is the `MIXED` symbol, which a second copy would mint afresh, so an inlining package never uses
it.

## Outside kernels

**blits** (`@msb235/blits`) is the innermost animation kernel: voices, clocks, easing, and mixing. It is not a
`@weasel-js` package and has its own version. `animator`, `core`, and `react` take it as a peer, and `clock`,
`geom`, and `ui` as a dependency. A timing or curve capability is built in blits first and carried by
weasel, never reimplemented beside it. The animator is [§8.2](../../ontology.md#82-the-animator-animator).

## The package map

Sorted by tier, then by name. "Needs at runtime" is measured from the code: a blank cell means the package
runs in Node or a worker. "Weasel peers" are the `@weasel-js` packages the app installs beside it.

This table is drawn by `npm run guide:package-map -- --write` from the manifests, the marks in the
repository README's package table, and the script's own list of sections. Don't edit it by hand.

<!-- package-map:start -->

| Package | Tier | Needs at runtime | Weasel peers | Covered in |
|---|---|---|---|---|
| `core` | `core` | React, a browser, WebGL2 | `font` | [Part 3](../../ontology.md#3-the-scene), [Part 4](../../ontology.md#4-drawing), [Part 5](../../ontology.md#5-input) |
| `animator` | `base` | React under `/react` |  | [§8.2–§8.4](../../ontology.md#82-the-animator-animator) |
| `clock` | `base` | React under `/react` |  | [§8.1](../../ontology.md#81-clocks-clock) |
| `cursor` | `base` |  |  | [§5.17](../../ontology.md#517-cursors) |
| `font` | `base` | a browser |  | [§7.3](../../ontology.md#73-fonts-font) |
| `geom` | `base` |  |  | [§2.1](../../ontology.md#21-geometry-geom) |
| `gestures` | `base` | a browser |  | [§5.1–§5.2](../../ontology.md#51-gestures) |
| `history` | `base` |  |  | [§2.4](../../ontology.md#24-history-history) |
| `icons` | `base` | React under `/react` |  | [§11.4](../../ontology.md#114-icons-icons-icons-plugin) |
| `menu` | `base` | a browser |  | [§11.5](../../ontology.md#115-menus-menu) |
| `modes` | `base` | React under `/react` |  | [§5.19](../../ontology.md#519-modes-and-capabilities-modes) |
| `paint` | `base` |  |  | [§2.2](../../ontology.md#22-paint-and-stroke-paint-stroke-paint-kinds) |
| `paint-kinds` | `base` | React, a browser |  | [§2.2](../../ontology.md#22-paint-and-stroke-paint-stroke-paint-kinds) |
| `prefs-schema` | `base` |  |  | [§12.1](../../ontology.md#121-schemas-prefs-schema) |
| `quantity` | `base` |  |  | [§2.5](../../ontology.md#25-numbers-with-units-quantity) |
| `react` | `base` | React, a browser |  | [§2.7](../../ontology.md#27-shared-react-pieces-react), [§12.3](../../ontology.md#123-kit-settings-react) |
| `registry` | `base` |  |  | [§2.3](../../ontology.md#23-registries-registry) |
| `renderer` | `base` | a browser, WebGL2 | `font` | [§4.2](../../ontology.md#42-the-renderer-renderer) |
| `routing` | `base` | React, a browser |  | [§5.3–§5.13](../../ontology.md#53-actions) |
| `select` | `base` |  |  | [§2.8](../../ontology.md#28-selection-as-a-value-select) |
| `stroke` | `base` |  |  | [§2.2](../../ontology.md#22-paint-and-stroke-paint-stroke-paint-kinds) |
| `text` | `base` | a browser | `font` | [§7.1–§7.2](../../ontology.md#71-runs-and-styles-text) |
| `tiles` | `base` |  |  | [§4.12](../../ontology.md#412-large-scenes) |
| `ui-input` | `base` | a browser |  | [§11.2](../../ontology.md#112-headless-behavior-ui-input-ui-logic) |
| `devtools` | `plugin` | React, a browser | `core` | [§14.1](../../ontology.md#141-devtools-devtools) |
| `diagram` | `plugin` | React, a browser | `animator`, `audio` (optional), `core`, `font`, `geom`, `react`, `simulation`, `text-tools` | [§10.3](../../ontology.md#103-diagrams-diagram-diagram-elk) |
| `dither` | `plugin` | a browser, WebGL2 |  | [§9.6](../../ontology.md#96-print-and-one-bit-output-dither-p-touch) |
| `editing` | `plugin` | React, a browser | `core`, `geom` | [§6.1–§6.7](../../ontology.md#61-selecting-editing) |
| `export` | `plugin` | React, a browser | `core` | [§9.2](../../ontology.md#92-export-export) |
| `guides` | `plugin` | React, a browser | `core`, `geom` | [§6.11](../../ontology.md#611-placement-aids-guides) |
| `hud` | `plugin` | React, a browser, WebGL2 | `core`, `font` | [§11.6](../../ontology.md#116-widgets-on-the-canvas-hud) |
| `measure` | `plugin` | React, a browser | `core`, `geom` | [§6.12](../../ontology.md#612-measuring-measure) |
| `minimap` | `plugin` | React, a browser | `animator`, `core` | [§4.8](../../ontology.md#48-views-within-a-canvas-and-parallax) |
| `parallax` | `plugin` | React, a browser | `core` | [§4.8](../../ontology.md#48-views-within-a-canvas-and-parallax) |
| `path-tools` | `plugin` | React, a browser | `core`, `geom` | [§6.8–§6.9](../../ontology.md#68-paths-path-tools) |
| `plot` | `plugin` | React, a browser | `core`, `text-tools` | [§10.2](../../ontology.md#102-scales-and-charts-scale-plot) |
| `replay` | `plugin` | a browser | `core` (optional) | [§9.9](../../ontology.md#99-recorded-input-replay) |
| `rig` | `plugin` | React, a browser | `core`, `geom` | [§6.14](../../ontology.md#614-rigging-rig) |
| `symmetry` | `plugin` | React, a browser | `core`, `geom` | [§6.13](../../ontology.md#613-symmetry-symmetry) |
| `text-tools` | `plugin` | React, a browser | `core`, `geom` | [§6.10](../../ontology.md#610-text-on-a-canvas-text-tools-text-dom) |
| `ui-canvas` | `plugin` | React, a browser | `core`, `editing`, `guides` | [§11.7](../../ontology.md#117-components-bound-to-a-scene-ui-canvas) |
| `audio` | `other` | a browser, Web Audio |  | [§8.10](../../ontology.md#810-sound-audio) |
| `bidi` | `other` |  |  | [§7.4](../../ontology.md#74-shaping-and-direction-text-shaping-bidi) |
| `brush` | `other` | React, a browser |  | [§6.15](../../ontology.md#615-brushes-and-tool-options-brush) |
| `d3` | `other` | React, a browser | `animator`, `core` | [§8.9](../../ontology.md#89-data-joins-d3) |
| `diagram-elk` | `other` |  | `core`, `diagram`, `geom` | [§10.3](../../ontology.md#103-diagrams-diagram-diagram-elk) |
| `diagram-formats` | `other` | React, a browser | `core`, `diagram`, `export`, `plot`, `svg` | [§9.8](../../ontology.md#98-diagram-files-diagram-formats) |
| `editor` | `other` | React, a browser | `core`, `editing`, `font`, `guides`, `prefs`, `prefs-schema`, `text-tools`, `ui` | [§13.1](../../ontology.md#131-the-editor-frame-editor) |
| `forge` | `other` | React, a browser | `core`, `labkit` | [§13.3](../../ontology.md#133-the-component-workshop-forge) |
| `headless` | `other` | WebGL2 |  | [§4.10](../../ontology.md#410-rendering-off-screen) |
| `icons-plugin` | `other` |  |  | [§11.4](../../ontology.md#114-icons-icons-icons-plugin) |
| `kernel3d` | `other` | React, a browser | `core`, `editing` | [§10.1](../../ontology.md#101-3d-kernel3d-geom3d) |
| `labkit` | `other` | React, a browser, WebGL2 | `core`, `text-tools`, `theme` | [§13.2](../../ontology.md#132-labs-labkit) |
| `lottie` | `other` | React, a browser | `animator`, `svg` | [§9.7](../../ontology.md#97-lottie-lottie) |
| `loupe` | `other` | React, a browser |  | [§11.8](../../ontology.md#118-the-loupe-loupe) |
| `p-touch` | `other` | React, a browser | `core` | [§9.6](../../ontology.md#96-print-and-one-bit-output-dither-p-touch) |
| `pdf` | `other` | a browser | `core` (optional), `export` (optional) | [§9.4](../../ontology.md#94-pdf-pdf) |
| `prefs` | `other` | React under `/react`, a browser |  | [§12.2](../../ontology.md#122-stores-prefs) |
| `prefs-editor` | `other` | React, a browser | `core` | [§12.5](../../ontology.md#125-editing-a-schema-prefs-editor) |
| `scale` | `other` |  |  | [§10.2](../../ontology.md#102-scales-and-charts-scale-plot) |
| `simulation` | `other` | React under `/react` |  | [§8.8](../../ontology.md#88-simulation-simulation) |
| `storage` | `other` | a browser |  | [§2.6](../../ontology.md#26-storage-storage) |
| `svg` | `other` | React, a browser | `animator`, `core`, `export`, `text-tools` | [§9.3](../../ontology.md#93-svg-svg) |
| `text-dom` | `other` | React, a browser |  | [§7.5](../../ontology.md#75-editing-text-in-the-dom-text-dom) |
| `text-shaping` | `other` |  |  | [§7.4](../../ontology.md#74-shaping-and-direction-text-shaping-bidi) |
| `theme` | `other` | React under `/react`, a browser |  | [§11.3](../../ontology.md#113-themes-theme) |
| `ui` | `other` | React, a browser | `animator` | [§11.1](../../ontology.md#111-the-ui-kit-ui) |
| `ui-logic` | `other` |  |  | [§11.2](../../ontology.md#112-headless-behavior-ui-input-ui-logic) |

<!-- package-map:end -->

## Read from

Every `packages/*/package.json` (`weasel.tier`, `exports`, `peerDependencies`), `scripts/lib/package-tiers.mjs`,
`scripts/package-graph.mjs`, `scripts/react-free-entries.mjs`, `scripts/gen-engine-entry.mjs`,
`scripts/check-lockstep.mjs`, `.changeset/config.json`, the repository `README.md`'s package table,
`packages/labkit/README.md` (why core is a peer), `docs/conventions.md` ("Bundling registry", "Preset names"),
and the repository's `CLAUDE.md` ("What gets its own package") (2026-12-12).
