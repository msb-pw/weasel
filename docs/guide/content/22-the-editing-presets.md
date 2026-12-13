# 22. The editing presets

Since Chapter 17, Boxes has run on `presets.draw`, which turns on everything `@weasel-js/editing` ships. Most of
that has had no button: a box can be turned by its handle, but nothing on the page sends one behind another, lines
three up, or gives one a gradient, though the action for each is registered. This chapter goes through the package
a family at a time, and gives Boxes an "Arrange" menu listing the arranging actions and a "Style" panel editing
the selected boxes' fill and stroke as whole paints.

```weasel-embed
chapter: 22
width: 832
height: 672
```

## What is in the package

`@weasel-js/editing/presets` exports each preset under a short name, and `presets.draw` includes them all:

| Preset | Actions | Reached by |
|---|---|---|
| `select` | `areaSelect`, `lassoSelect`, `clearSelection`, `select.pick`, `select.deep`, `group.enter`, `group.leave` | The select and lasso tools; a double-click; Escape |
| `selectAll`, `escape` | `selectAll`; `deselect` | Mod+A; Escape |
| `move` | `move`, `clone` | A drag on a body; with Alt, a drag that copies |
| `resize`, `rotate` | `resize`; `rotate` | A drag on a handle; a drag on the ring around the selection |
| `nudge` | `nudge.up`, `nudge.down`, `nudge.left`, `nudge.right` | An arrow key; with Shift, 10 units |
| `flip` | `flip` | Shift+H, Shift+V |
| `duplicate` | `duplicate`, `transformAgain` | Mod+Shift+D; Mod+D |
| `group` | `group`, `ungroup` | Mod+G; Mod+Shift+G |
| `reorder` | `reorder.forward`, `reorder.backward` | Mod+] and Mod+[; with Shift, all the way |
| `align`, `distribute`, `swap` | `align.left` and one for each other edge and center; `distribute.horizontal`, `distribute.vertical`; `swap` | No key |
| `style` | `setFill`, `setStroke`, `setFillOpacity`, `setStrokeOpacity`, `setStrokeWidth`, `setVertexColor` | No key |
| `delete` | `delete` | Delete, Backspace |
| `clipboard` | `clipboard.cut`, `clipboard.copy`, `clipboard.paste` | Mod+X, Mod+C, and a paste, once the app sources a `clipboard` dep (Chapter 27) |

Bundles gather most of these rows. `presets.edit` is select all, Escape, duplicate, delete, group, nudge, style,
the clipboard, and the context menu. `presets.arrange` is flip, reorder, align, distribute, and swap. Group and
ungroup come with `edit`, so a canvas given only `presets.arrange` cannot group. Every action here is one in
Chapter 9's sense: it acts on the operands, its `enabled` refuses with a reason, and it commits one undo entry.
[Presets](reference/05-input/14-presets.md#editings-presets) lists what every preset installs.

## Selecting

Under the select tool a press runs `select.pick` on pointer down, before any click, so a drag that follows starts
from the new selection. What it selects is the **press target**: the outermost group above the node under the
pointer, which is why a press on Work selects the group. Modifiers extend the selection by Chapter 8's click
policy. A press on one member of a selection of several is held back until release: it may be the start of a drag
of all of them, so only a click without a drag selects that member alone.

| Input | Action | Selects |
|---|---|---|
| A drag from empty page, under the select tool | `areaSelect` | The **marquee**: every node the rectangle touches. |
| A drag under the lasso tool | `lassoSelect` | Every node the drawn outline touches. |
| Mod+Alt and a press | `select.deep` | The node under the pointer itself, past every group. |
| A double-click on a group | `group.enter` | Nothing yet: it enters the group. |

The marquee and the lasso take each hit at the depth a click would, add to the selection when Shift is held at the
press, and write no undo entry. A drag with no extent is a click on empty page, which clears the selection.

**Entering a group** moves the boundary a press resolves at. Double-click the group, and a press on Work selects
Work, a marquee takes members, and Mod+A selects only what the group holds. Escape leaves one level before it
clears the selection, and a press outside the group's box leaves it too.
[Selecting](reference/06-editing/01-selecting.md) has each rule.

## Transforming

Move, resize, and rotate are ongoing actions of the kind Chapter 14 built: each frame's poses sit in the scene's
overrides, release commits one batch, and Escape drops it. Shift constrains each one (a move to an axis, a resize
to its aspect, a rotate to steps of 15 degrees), and Ctrl suspends snapping. They take their options from
`<SceneCanvas selectTool>`, a `SceneCanvasSelectTool` with a `move`, a `resize`, and a `rotate` field.

| Action | Does | Worth knowing |
|---|---|---|
| `move` | Translates the selection. A press on an unselected body selects it first. | A node in a turned group moves the way the pointer does on screen. |
| `clone` | The same drag with Alt held: copies each selected node with its subtree, and selects the copies. | The originals stay, and stay snap targets. |
| `resize` | One node resizes in its own frame, so a turned box keeps its angle and the corner opposite the handle stays put. | Several nodes share the axis-aligned box around what they draw; a turned member keeps its own frame. A stroke does not scale. |
| `rotate` | Turns the selection about the center of what it draws. | `selectTool.rotate.pivot` set to `'each'` turns every node about its own center; `rotate: false` hides the handle. |
| `nudge.*` | Moves by 1 world unit, or 10 with `magnitude: 'big'`. | Refuses a step that rounding would absorb. |
| `flip` | Mirrors each node in place, across `axis`, `'x'` or `'y'`. | `pivot: 'union'` mirrors about the selection's box, so nodes trade sides. A mirror negates a rotation. |
| `duplicate` | Copies the selection 12 units down and right, and selects the copies. | |
| `transformAgain` | Repeats the last move, nudge, rotate, resize, or duplicate on whatever is selected now. | With nothing to repeat, it duplicates. |

`flip` declares **variants**: named sets of params, each with its own label and icon, here "Flip Horizontal" and
"Flip Vertical". A menu or a bar lists a row for each variant of an action, and a key binding passes the same
params.

What `transformAgain` repeats is kept for each scene, relative to the selection, so it applies to the next thing
selected. A drag of a duplicate's new copies folds into it: duplicate a box, drag the copy aside, and each Mod+D
after that steps one more copy along by the same offset.
[Transform again](reference/06-editing/02-transforming.md#transform-again) lists what records and what forgets.

**Behaviors** change a kit drag without replacing it, as Chapter 14 showed with `clampMinSize` on Boxes' resize.
A move takes its own from `selectTool.move.behaviors`. `clampMove({ bounds })` keeps every dragged node inside a
world rect, in the preview, the commit, and a clone's copies. `snapBackOrDelete({ radius, onFreeRelease })` puts
the nodes back on a release within `radius` of where they started; past it, `onFreeRelease` says whether they go
back too (`'snap-back'`) or are deleted (`'delete'`), which is how a drag off a tray removes a piece. The array's
order is the priority, and `clampMove` goes last. [Built in](reference/05-input/08-behaviors.md#built-in) has the
rest, and [Transforming](reference/06-editing/02-transforming.md) each action's rules.

## Arranging

`group` and `ungroup` are Chapter 9's. The others change where nodes sit against each other:

| Action | Needs | Does |
|---|---|---|
| `reorder.forward`, `reorder.backward` | A selection | Moves it in paint order within its parent, never out of it. Each has a variant for one step and one for `distance: 'extreme'`: "Bring Forward", "Bring to Front", "Send Backward", and "Send to Back". |
| `align.left` and the rest | Two nodes | Puts one edge or center of each on that of the box around them all. |
| `distribute.horizontal`, `distribute.vertical` | Three nodes | Makes the distances between centers equal, or with `mode: 'gaps'` the empty runs between boxes. The outermost two stay put. |
| `swap` | Exactly two nodes | Trades their places. By default the two must be of one kind and one size. |

Align and distribute measure each node by its **drawn box**: the axis-aligned box around what the node draws,
stroke included. A box with a thick stroke lines up by its ink, and a turned box by the reach of its corners. They
read the document, not a preview, and they leave out a member that another selected member carries, since moving
the carrier moves it already. Align's `to` param names what to line up against in place of the union: a point, a
rect, `{ node }`, or `'pointer'`, and then one node is enough. Aligning what is aligned records nothing.

Align, distribute, and swap have no keys. Boxes bound some of the aligns in Chapter 15's keymap, and now reaches
all of them from a menu, in the smallest form a menu takes: Chapter 21's `as: 'menu'` group on a `PrefsBar`.
Chapter 28 covers menus. Every kit action names an **action group** in its `group` field, and
`@weasel-js/editing/groups` exports those names. A `pref.actions(group)` leaf is a row for every registered
action in the group, one for each variant:

```ts
--8<-- "boxes/src/steps/22-editing/arrange.ts:19:34"
```

```tsx
--8<-- "boxes/src/steps/22-editing/Boxes.tsx:224:225"
```

The menu is resolved each time it opens, against the canvas last pressed. Each row asks its action's `enabled`,
so "Distribute Horizontally" is disabled while two boxes are selected, and each row shows its action's key.
[Arranging](reference/06-editing/03-arranging.md) has the rules.

## Style

`setFill` and `setStroke` are ongoing actions that no gesture is bound to. A control runs them: a color picker's
drag is the run. Both take `PaintParams`:

| Param | Meaning |
|---|---|
| `color` | A hex color, written into the paint already there. Six digits keep that paint's alpha. |
| `paint` | A whole `Paint` of any kind, written as given. `null` is None: the record loses its `paint` and keeps the rest, so a stroke keeps its width and dash for the next paint. |
| `ids` | The nodes to paint, in place of the selection. |

While one runs, the canvas draws each target with the new paint and the document is untouched. A commit reads each
node again, merges the paint in, and writes one entry, "Set fill" or "Set stroke"; a cancel writes nothing.
`setFillOpacity` and `setStrokeOpacity` take `{ alpha01 }` and change only the paint's `opacity`, the one alpha
every kind of paint has.

`useOngoingAction(actionId)`, from `@weasel-js/core`, is a control's hold on such an action: `input(params)`
opens a run or moves it, `commit(params?)` ends it as one edit, and `cancel()` ends it unkept.
`useActionEdit(actionId, toParams, value)`, from `@weasel-js/ui`, turns that hold into the callbacks of Chapter
21's edit protocol, so any kit control drives any ongoing action. It also returns `shown`, the value to draw,
which follows the preview while the document still holds the old paint.

The kit's **paint editors** keep that protocol, and all but the last write nothing themselves:

| Component | From | Edits |
|---|---|---|
| `PaintInput` | `@weasel-js/ui` | A whole paint or None: a bar of kinds over the chosen kind's editor. |
| `PaintField` | `@weasel-js/ui` | The same in one row: a swatch naming its kind, which opens `PaintInput` in a popover. |
| `GradientEditor` | `@weasel-js/ui` | A gradient's kind and stops. |
| `FillStrokeSwatch` | `@weasel-js/ui` | A fill and a stroke as one overlapping pair. |
| `SceneGradientHandles` | `@weasel-js/ui-canvas` | One node's gradient on the canvas: where it starts and ends, dragged on the artwork. It writes through `setFill` or `setStroke` itself. |

Each row of Boxes' style panel is a `PaintField` over `setFill` or `setStroke`, inside a `Field` that shows its
name. The panel passes `ids`: without them the actions paint whatever is selected, and a selected group would be
handed a fill its data has no place for.

```tsx
--8<-- "boxes/src/steps/22-editing/StylePanel.tsx:19:58"
```

Boxes now has two editors over one fill, and they are different things. The inspector's "Fill" row, from Chapter
21, is one leaf at one path, `data.fill.paint.color`. It exists only while the paint is a solid color, and it
writes that color as an "Edit Fill" entry. The style panel edits the paint whole, of any kind, through the action
that previews it. Both read the scene, so each shows the other's edit: set Start's fill to None or to a gradient in
the panel, and the inspector's "Fill" row leaves, as it always has for Done. Boxes mounts no gradient handles, so
a gradient set here keeps the direction its editor gave it. A box set to None is still picked anywhere inside it:
its painter declares no `ink`, and Chapter 18 said such a painter is read as filled.

The **active paints** are the fill and stroke the next drawn shape takes, with a focus saying which of the two a
color pick edits. They are the shared `fill` and `stroke` tool options, read with `useActivePaints`, and painting
the selection with them is a separate step, `usePaintSelection`, so an app decides whether a swatch pick does
both. Boxes has none: its box tool takes a new box's colors from the preferences, which Chapter 20 gave to the
person. The **eyedropper**, `useEyedropperTool({ onPick })`, is a tool on the key I that samples the color under
a click, from the canvas's pixels or, given `colorOf(id)`, from the node's data. It hands the color to `onPick`
and writes nothing. [Style](reference/06-editing/04-style.md) covers all of it.

## Delete

`delete` removes its operands as one "Delete" entry and empties the selection. What a removal takes is wider than
what was selected. It is the **removal closure**: each node, its subtree, every node that derives from any of
those, which Chapter 25 covers, and their subtrees in turn. Deleting Start takes its label, and deleting the group
takes Work and Done. `scene.removalClosure(ids)` answers the set without removing anything.

The action reads the closure before it acts. `enabled` answers `'locked'` when the removal would reach a locked
node, whether selected, inside a selected group, or a dependent, and `run` asks the same question, so a batch
never stops halfway. Each op records its node's place among its siblings, so undo puts every node back in its
slot. `createDeleteAction({ commit })` builds a delete with a commit of the app's own.
[Delete](reference/06-editing/05-clipboard-duplicate-and-delete.md#delete) has the op order.

## Rotated poses

A rect pose's `rotation`, from Chapter 5, is a turn about the center of the unrotated box, and a child's adds to
its parent's. Press "Turn group" and the rest of the app meets turned nodes:

| Part | What rotation asks of it |
|---|---|
| A painter | Nothing. It draws its node upright in the pose it is handed, and the canvas applies the turn. |
| Picking | Nothing. A press is tested against the painter's ink, in the node's frame. |
| An affordance | Nothing, when its regions are declared in the node's frame, as Chapter 18's handle is. The kit's resize handles sit on the turned box's corners, and their cursor turns with it. |
| Code that reads `pose.x` and `pose.y` as a place on screen | A change. They are the corner of the unrotated box in the parent's frame. Chapter 14's own move was right only under a parent that was not turned. |
| Anything that needs one box for several nodes | A choice the kit has made: the drawn box, axis-aligned, which align, distribute, a new group, and a shared resize all use. |

A pose that cannot hold a turn, such as Chapter 24's path pose, is left out of a rotate, and the handle shows only
when every selected node can turn.
[Poses and frames](reference/03-the-scene/05-poses-and-frames.md#transforms-on-a-pose) has the arithmetic.

## Taking part of a preset

Every preset in this chapter's first table but `select`, `move`, `resize`, and `rotate` is a bundle, so each can
be turned on alone, as Chapter 15 turned on `presets.align` before Boxes had `presets.draw`. A bundle brings what
it includes: `presets.align` includes `presets.selection`, so it has a selection to act on.

Nothing takes one preset out of a bundle, or one action out of a preset. To leave a part out, list the others:
`presets.arrange` without swap is `presets.flip`, `presets.reorder`, `presets.align`, and `presets.distribute`. To
leave an action out, write a preset under an id of the app's own whose `actions` are the ones wanted, such as
`alignLeftAction` and `alignTopAction` from `@weasel-js/editing`. Boxes' menu needs no change either way: it
lists what is registered.

## The example

This step is Chapter 21's app with a menu and a panel added, and no new preset. `arrange.ts` gains `ARRANGE_MENU`
beside the keymap, and the "Edit" bar draws it with `PrefsBar`, last in its row. `StylePanel.tsx` is new, in a
"Style" panel of the sidebar under the inspector, and says "No box selected" while none is. The "Group" and
"Ungroup" buttons stay; the menu lists the same actions with the rest.

## Testing the step

```tsx
--8<-- "boxes/src/steps/22-editing/Boxes.browser.test.tsx"
```

The first test pins that the menu lists actions it never names, that "Align Left" picked from it moves only the
box that was not already leftmost, and that the move is one "Align" entry. The second pins that the style panel
appears with a selected box, that picking None is one "Set fill" entry which lets the backdrop show through Start
and leaves the stroke alone, and that the inspector's "Fill" row leaves with the color it edited. They run in a
real browser because the canvas needs WebGL.
