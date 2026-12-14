# 52. WeaselDraw: a general vector editor

WeaselDraw (`apps/draw`) is the repository's general vector editor: shapes, paths, and text on pages, saved as SVG
files and kept between visits in the browser. It runs one `<SceneCanvas>` inside the editor frame, and it takes nearly
all of the engine. This chapter reads it for what it takes from the engine as it comes, where it changes what the
engine does, how it keeps documents, commands, and preferences, and what it keeps for itself rather than leaving to
a package. Every passage quoted is the app's own source.

[In this repository](reference/16-apps/01-in-this-repository.md#weaseldraw-appsdraw) lists the app's entry and every
package it imports. Its parts, and the chapters that taught what each is built on:

| Part | Where | Built on | Chapter |
|---|---|---|---|
| The document | `drawDocument.ts`, `App.tsx` | `useScene` with two layers, a registry of derive functions, and `useSelection` | [5](05-the-scene-tree.md), [8](08-selection-and-groups.md), [25](25-nodes-that-follow-other-nodes.md) |
| The canvas | `Workspace.tsx`, `drawFeatures.ts` | One `<SceneCanvas>` with three presets | [17](17-presets-and-contributions.md) |
| The tool palette | `Editor.tsx` | The packages' tool sets | [16](16-tools.md) |
| Commands and keys | `appCommands/`, `fileCommands.ts`, `constraintKeys.ts` | Actions, deps, and `tune` | [9](09-actions.md), [10](10-deps-and-the-adapter.md), [13](13-bindings-and-the-dispatcher.md) |
| Copy and paste | `Toolbar.tsx`, `Workspace.tsx` | The `clipboard` dep and `ingestion` | [27](27-clipboard-drop-and-paste.md) |
| Menus | `menuBar.ts`, `menus.ts` | `editorMenuBar` runs and the shell's context menus | [28](28-menus-and-commands.md), [32](32-the-editor-frame.md) |
| Modes | `modality/` | `useModeMachine` with `DEFAULT_MODES`, scoping, and the entered group | [29](29-modes-and-capabilities.md) |
| Preferences | `prefs.ts`, `drawPrefsDialog.tsx` | One prefs store, with the packages' schemas inside it | [20](20-schemas-and-stores.md), [21](21-one-schema-every-surface.md) |
| Toolbars and panels | `surfaces/` | Prefs schemas drawn as bars, panels, or menus | [21](21-one-schema-every-surface.md), [30](30-the-ui-kit.md) |
| The frame and the session | `Editor.tsx`, `openSession.ts`, `useSessionPersistence.ts` | `<EditorShell>` and session records in IndexedDB | [32](32-the-editor-frame.md) |
| Files and export | `saveSvg.ts`, `openSvg.ts`, `exportPage.ts` | SVG in and out, and the export registry | [27](27-clipboard-drop-and-paste.md), [40](40-export-and-rendering-off-screen.md) |
| Recording | `recording/` | `@weasel-js/replay` | [50](50-devtools-debugging-and-tests.md) |

## What it takes whole

**The presets.** Every behavior on the canvas comes from presets ([Chapter 17](17-presets-and-contributions.md)),
named once in a module of their own:

```ts
--8<-- "draw/src/drawFeatures.ts"
```

`presets.draw` turns on the kit's editing, path-tools' preset brings every family path-tools ships, from the pen and path
edit to its warps and constraints, and text-tools' brings text. A fourth joins while the "Spacing hints" preference
is on: `useSpacingHints` answers `createSpacingHintsPreset` from `@weasel-js/guides`, or nothing. Because a preset
turned off is a preset left out of the list, a preference can switch a whole feature without the app knowing what
the feature binds.

**The tools.** WeaselDraw defines no tool of its own; it has no `defineTool` anywhere in its source. It asks for the
kit's tools by set, takes the tools that path-tools and text-tools build with hooks, and adds three more from
packages: measure's `useMeasureTool`, and editing's `useEyedropperTool` and `useOpacityScrubTool`. The canvas's props
show all of it, with the overrides the next section reads:

```tsx
--8<-- "draw/src/Workspace.tsx:scene-canvas"
```

`defaultTools` asks for built-ins by set, and `tools` adds the tools built by hooks ([Chapter 16](16-tools.md)).
The palette lists the packages' tool sets, `SELECT_TOOLS` to `SLICE_TOOLS`, and is handed the mode registry with
`ineligible="hide"`, so a tool the open mode does not allow leaves the palette
([Chapter 29](29-modes-and-capabilities.md)).

**The modes.** `useModality` makes one machine on the scene with `useModeMachine` and `DEFAULT_MODES`: the app runs
every mode the modes package ships, and defines none. Of the machine's options it sets only `journalSoftModes`, read
from the "Undo inside a mode" preference, so a person decides whether a mode's edits land on the history as one
step or each as its own ([Chapter 29](29-modes-and-capabilities.md)).

**The frame.** `Editor.tsx` mounts `<EditorShell>` ([Chapter 32](32-the-editor-frame.md)) with the app's store,
menus, and dialog. The page strip and the page and session hooks come from the frame. By its imports, the app uses
none of `animator`, `audio`, `diagram`, `kernel3d`, `minimap`, `plot`, or `simulation`, and it creates no editing
sessions ([Chapter 38](38-documents-and-editing-sessions.md)): its document is one scene with one history.

## Where it overrides

The rule from [Chapter 10](10-deps-and-the-adapter.md) is that an app changes what a kit action does by sourcing what
the action reads, never by replacing the action. WeaselDraw does that for the clipboard and for path edit's aids,
and makes its other changes through props the canvas offers for them.

**The clipboard.** The kit's copy, cut, and paste actions call the `clipboard` dep, and the kit sources none
([Chapter 27](27-clipboard-drop-and-paste.md)). The app builds one from `useClipboardOps` in its toolbar and
publishes it:

```tsx
--8<-- "draw/src/Toolbar.tsx:clipboard-dep"
```

Its options are where the app differs: `produceFlavors` adds the copy as SVG, under `image/svg+xml` and as
`text/plain`, so it pastes into other drawing programs, and `pasteInto` reads the `insertInto` dep, so the Paste
button lands a copy in the entered group. Through the canvas's `ingestion` prop, a dropped or pasted SVG file is
unpacked into nodes by `unpackSvgFiles` rather than kept as one image.

**Which aids path edit shows.** Path edit's overlays, its direction marks, curvature comb, poise lines, and fillet
widgets, are each a piece of chrome whose rule the `chromeRules` dep holds; the `pathEdit.show.*` toggles write it.
The app makes those toggles preferences by sourcing the dep from a contribution:

```ts
--8<-- "draw/src/usePathOverlays.ts:prefs-chrome-rules"
```

An id that is one of path edit's aids reads and writes the View preferences' Path editing group; any other id goes
to `below()`, the canvas's own source. The View menu's rows for the aids are the same `pathEdit.show.*` actions, so
the menu, the preferences dialog, and the canvas agree without the app writing a toggle.

**The rest are props and values.** Path-tools' constraint actions ship with no keys, so `tune={DRAW_TUNE}` adds
Alt+Shift keys beside them ([Chapter 13](13-bindings-and-the-dispatcher.md)). `routing={DRAW_NODE_ROUTING}` gives
each path effect a routing kind of its own, by which the Properties panel titles it
([Chapter 21](21-one-schema-every-surface.md)). `geometry={{ picking: 'shape' }}` picks on a shape's drawn outline,
so a click on the notch of a star reaches what is behind it ([Chapter 18](18-picking-affordances-and-cursors.md)).
A new shape's fill is `INITIAL_FILL`, a blue tool-option paint, so a shape drawn on the white page shows.

## Documents, commands, and prefs

### Documents

A drawing is one scene: `useScene` over `DRAW_LAYERS`, a content layer and an annotation layer that holds
measurements, and `DRAW_REGISTRY`, the derive functions for group bounds, symmetry copies, and the kit's path effects,
so a document holding any of them saves and opens again ([Chapter 25](25-nodes-that-follow-other-nodes.md)).

**The session.** Between visits the drawing lives in IndexedDB. `openSession` calls the frame's `openSessionRecords`
over `createIndexedDbAdapter({ database: 'weaseldraw' })`, which moves a newer session across from `localStorage`, and
leaves the session in `localStorage` where IndexedDB will not open. The scene is built from those records, which read
synchronously only once they are open, so the entry waits on them before the app renders at all:

```tsx
--8<-- "draw/src/main.tsx:session-opened"
```

`useSessionPersistence` is the frame's hook under the app's keys, handed the records as `records`. `loadInitial` reads
the scene back with `readStored`, and a session it cannot read, or none, gives one page with a rectangle labeled
Welcome.

**The file.** File, then Save writes every page as one SVG through `exportDocumentSvg`, and Open reads one back
through `parseSvg` and `svgNodesToKitDrafts`; an SVG is the document's durable form. Both declare draw's old `wd:`
namespace (`svgLegacy.ts`): Open reads files written before the kit had a scene vocabulary, and Save writes the
first page's paper size there for readers from before pages. New is an undoable command, with a variant for each
paper size:

```ts
--8<-- "draw/src/fileCommands.ts:new-command"
```

Replacing the pages and the background runs in one batch named "New document", so Undo brings the old drawing back.
The filename is document state outside the history, and is not restored.

**Export.** `registerDrawExports` adds SVG and PDF to `@weasel-js/export`'s PNG, and File, then Export lists every
format registered, read live ([Chapter 40](40-export-and-rendering-off-screen.md)).

### Commands

Each button in the command row runs an action, so a button's shortcut is the binding that fires it. The kit's
actions come from the presets. The app's own commands are actions too: the toggles for the grid, snapping, rulers,
the bounded view, symmetry, and each toolbar and panel, and Commands, which opens the palette on Mod+K. Each reads
one dep the app defines, `appCommands` ([Chapter 10](10-deps-and-the-adapter.md)). One contribution carries the
actions, the dep's source, and the app's context menus:

```ts
--8<-- "draw/src/appCommands/index.ts:app-commands-contribution"
```

`watch` tells the canvas when the state `read` returns has changed, so a toggle's button redraws. The file commands
are registered from the toolbar through the frame's `useNewCommand`, `useOpenCommand`, and `useSaveCommand`, which
bind Alt+N, Mod+O, and Mod+S unless told otherwise.

**Menus.** The menu bar is the frame's `editorMenuBar` over runs of action rows the app files under File, Edit,
Arrange, and View (`menuBar.ts`, [Chapter 32](32-the-editor-frame.md)). The shell draws it, and `menuBar="inline"`
hands it to the app's `topbar` function, which puts it first in the toolbar's row. The context menus are the
shell's two, with one addition:

```ts
--8<-- "draw/src/menus.ts:selection-menu"
```

A menu filed under the id of the shell's selection menu adds its sections after the shell's rather than replacing
them. Here it adds the `enterPathEdit` and `enterTextEdit` actions while the press is on a selected body, and the
same menu, with those rows, is what a row of the Layers panel opens ([Chapter 28](28-menus-and-commands.md)).

### Preferences

One store holds every preference, opened on first use over `localStorage`, one record per leaf under the prefix
`weaseldraw.prefs/` ([Chapter 20](20-schemas-and-stores.md)). Its schema's groups are Interface, View, Text, Modes,
Loupe, Input recording, and Tools. Most of the View group is schemas the packages ship for their own
settings: `pageGridSchema` from the editor frame, `rulersSchema` from guides, `symmetrySchema`, and path-tools'
`pathEditAidsSchema`; the loupe's group is `loupePrefsSchema` from `@weasel-js/hud`. The Tools group is
`toolOptionsPrefs` over every tool that has options, and `drawToolOptionValues` hands the canvas
`prefsToolOptionValues` over that group, so a tool's options are preferences and survive a reload
([Chapter 21](21-one-schema-every-surface.md)).

The schema adds two leaf kinds of its own. A `registry-enum` leaf picks from a registry at run time, as the last-used
tool picks from the canvas's tools, and a `data` leaf holds a value other code owns, such as the toolbar layout. Each
has a validator in the store, and a renderer in the preferences dialog through `<EditorShell prefsDialog>`. The
store opens with the app's `MIGRATIONS`, each taking stored records one version forward.

**The chrome is drawn from schemas**, [Chapter 21](21-one-schema-every-surface.md)'s rule carried to the app's own
toolbars and panels. Each of them but the tool palette and the status bar is a **surface asset**: a prefs schema
with the surfaces it may be drawn on.

```ts
--8<-- "draw/src/surfaces/types.ts:surface-asset"
```

The Arrange asset, for one, is a group of `pref.actions` runs, by registry group. Drawn as a bar it goes through the
kit's `PrefsBar`, as a panel through `PrefsForm` inside a `SidebarPanel`, and as a menu through `BarMenu`, each with a
switch to the other surfaces. Which surface each asset is on, and whether its panel is hidden or collapsed, is the
`ui.surfaces` preference, so the layout a person chooses is kept like any other setting.

## What stayed in the app

The repository records the code the app holds that a package could have taken, each item kept on purpose in a
survey of 2026-12-03. Read against the source, every one is a value or a history only this app has, set on a
mechanism a package already owns:

| What | Why it is the app's |
|---|---|
| `svgLegacy.ts`, `persistence.ts` (`migrateLegacyPaint`), `docPersistence.ts`, `sceneLoading.ts`, `surfaces/prefsMigration.ts` | Draw's own old formats, storage keys, and preference versions. What runs them is the packages': `readStored`, the session hook, and the prefs store's `migrations`. |
| `prefs.ts`, `surfaces/`, `constraintKeys.ts` | The app's schema, its chrome layout, and its choice of keys, written in the kit's types (`PrefGroup`, `ActionTunings`). |
| `useGrid`, `useRulers`, `useViewBounds`, `useSymmetry`, `useRightSidebarWidth` | Thin adapters from a preference to a hook or prop: the editor frame's `usePageGrid` and `useEditorRulers`, the canvas's `viewBounds`, `useSymmetrySession`, and the sidebar's resize handle. |
| `dev/registryProbe.tsx`, `dev/registryData.ts`, `dev/registryEntries.ts`, `dev/detail/` | Catalogs of draw's own registries, drawn by devtools' `RegistryBrowser` on a dev page. |
| `opacityScrub/OpacityHud.tsx` | A chip showing the percent `useOpacityScrubTool` returns. |
| `exportPage.ts` | File names and the PNG scale, over the frame's `downloadExport`, which WeaselChart shares. |
| `usePickColor`, the loupe's icons, the entered group's tint, `useModality`'s preference, the recorder's F9 key, the blue initial fill, the session keys | Choices of value: what a picked color does, a glyph, a color, which history Undo walks inside a mode, a key, a paint, and a name. |

`useGrid` shows the shape of an adapter: a preference group in, the frame's grid hook in the middle, and out the
layer, the snap source, and the toggles the app's commands call:

```ts
--8<-- "draw/src/useGrid.ts:use-grid"
```

Drawing the grid and snapping to it are `usePageGrid`'s, and the settings' schema is the frame's `pageGridSchema`;
the app owns where the setting is stored and which commands toggle it.
