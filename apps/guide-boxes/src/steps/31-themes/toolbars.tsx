import type { ReactNode } from 'react';
import {
  HOME_VIEW, addPage, adjacentPage, nextPageId, pagesOf, zoomAt,
  type PlacedPage, type Scene, type SceneCanvasApi,
} from '@weasel-js/core';
import { usePref } from '@weasel-js/prefs/react';
import { Bar, type BarOrientation } from '@weasel-js/ui/components/Bar';
import { Button } from '@weasel-js/ui/components/Button';
import { ColorField } from '@weasel-js/ui/components/ColorField';
import { ColorModeControl } from '@weasel-js/ui/components/ColorModeControl';
import { Field } from '@weasel-js/ui/components/Field';
import { Slider } from '@weasel-js/ui/components/Slider';
import type { DockBar } from '@weasel-js/ui/components/ToolbarDock';
import { ActionButton } from './ActionButton';
import type { BoxesLayer } from './Boxes';
import { COMMANDS } from './Commands';
import { ID, PAGE_SIZE } from './document';
import type { BoxesData } from './drawBox';
import { BOX_COLORS, colorIndexOf, recolor, setBoxColor } from './edits';
import { GridField } from './GridField';
import { shownPage, viewForPage } from './pages';
import type { BoxesPrefs } from './prefs';
import { PrefsButton } from './PrefsButton';
import { DOCKS, TOOLBARS, type ToolbarId } from './shell';

type BoxesScene = Scene<BoxesData, BoxesLayer>;

/** How far the buttons may zoom: 25% to 400%. */
const ZOOM_LIMITS = { min: 0.25, max: 4 };
/** How far one press of "Turn group" turns it: 15 degrees. */
const TURN = Math.PI / 12;

/** A toolbar as the dock takes it: it may sit in either dock or float over the workspace, and `render` draws it
 *  the way the dock says it runs. */
export function toolbar(id: ToolbarId, render: (orientation: BarOrientation) => ReactNode): DockBar {
  return { id, label: TOOLBARS[id], docks: DOCKS.map((dock) => dock.id), float: true, render };
}

/** What every toolbar is drawn in. Named, the kit's bar starts with its name, which a movable dock makes the handle
 *  that moves it. It draws its own strip, since a floating bar has none of the app's under it. Squeezed, it keeps
 *  the controls that fit and opens the rest from a button at its end. */
function Toolbar({ id, orientation, children }: { id: ToolbarId; orientation: BarOrientation; children: ReactNode }) {
  return (
    <Bar label={TOOLBARS[id]} lead="label" orientation={orientation} framed overflow="menu">
      {children}
    </Bar>
  );
}

interface ViewBarProps {
  orientation: BarOrientation;
  scene: BoxesScene;
  /** The main canvas, once it has mounted. */
  canvas: SceneCanvasApi | null;
  /** The canvas's size in CSS pixels. */
  size: { width: number; height: number };
  /** The scene's pages, in order. */
  pages: readonly PlacedPage[];
}

/** Zooming, fitting, and paging the main canvas, and the two buttons that move the group. */
export function ViewBar({ orientation, scene, canvas, size, pages }: ViewBarProps) {
  // The screen point the zoom buttons zoom about: the canvas's center.
  const center = { x: size.width / 2, y: size.height / 2 };
  const zoomBy = (factor: number) => canvas?.setView((view) => zoomAt(view, center, factor, ZOOM_LIMITS));
  // Fits a page chosen from the one the canvas shows most of: that page itself, or the next in page order.
  const show = (pick: (shown: PlacedPage | null) => PlacedPage | null) => canvas?.setView(
    (view) => viewForPage(pick(shownPage(pages, view, size)), size, view),
  );
  // A page edit is one undo entry. The page run's layout places the new page after the last.
  const addNewPage = () => addPage(scene, { id: nextPageId(pagesOf(scene)?.pages ?? []), ...PAGE_SIZE });
  // One write to the group's pose moves or turns everything in it.
  const moveGroup = () => {
    const pose = scene.get(ID.group)!.pose;
    scene.setPose(ID.group, { ...pose, y: pose.y + 40 });
  };
  const turnGroup = () => {
    const pose = scene.get(ID.group)!.pose;
    scene.setPose(ID.group, { ...pose, rotation: (pose.rotation ?? 0) + TURN });
  };
  // Ungrouping it removes the group these two buttons move.
  const hasGroup = scene.get(ID.group) !== undefined;
  return (
    <Toolbar id="view" orientation={orientation}>
      <Button onClick={() => zoomBy(1.25)}>Zoom in</Button>
      <Button onClick={() => zoomBy(1 / 1.25)}>Zoom out</Button>
      <Button onClick={() => show((shown) => shown)}>Fit page</Button>
      <Button onClick={() => canvas?.setView(HOME_VIEW)}>100%</Button>
      <Button onClick={() => show((shown) => adjacentPage(pages, shown?.id ?? null, 1, { wrap: true }))}>Next page</Button>
      <Button onClick={addNewPage}>Add page</Button>
      <Button disabled={!hasGroup} onClick={moveGroup}>Move group</Button>
      <Button disabled={!hasGroup} onClick={turnGroup}>Turn group</Button>
    </Toolbar>
  );
}

interface EditBarProps {
  orientation: BarOrientation;
  scene: BoxesScene;
  /** The color Paint fills with, which the app owns. */
  color: string;
  onColor(next: string): void;
}

/** The actions that edit the scene, each a button that finds its action by id, and the paint color. */
export function EditBar({ orientation, scene, color, onColor }: EditBarProps) {
  return (
    <Toolbar id="edit" orientation={orientation}>
      <ActionButton id="boxes.addBox" />
      <ActionButton id="delete" />
      <ActionButton id="duplicate" />
      {/* The kit's clipboard actions, on since Chapter 17 and refusing until Chapter 27 gave them a clipboard. */}
      <ActionButton id="clipboard.cut" />
      <ActionButton id="clipboard.copy" />
      <ActionButton id="clipboard.paste" />
      <Button onClick={() => recolor(scene)}>Recolor</Button>
      <ActionButton id="group" />
      <ActionButton id="ungroup" />
      <ActionButton id="nudge.right" params={{ magnitude: 'big' }} label="Nudge right 10" />
      <ActionButton id="boxes.paint" />
      <ColorField aria-label="Paint color" value={color} onChange={onColor} />
    </Toolbar>
  );
}

/** Undo and redo, and a slider whose drag is one entry of the history. */
export function HistoryBar({ orientation, scene }: { orientation: BarOrientation; scene: BoxesScene }) {
  const color = Math.max(colorIndexOf(scene, ID.start), 0);
  return (
    <Toolbar id="history" orientation={orientation}>
      <ActionButton id="undo" />
      <ActionButton id="redo" />
      <Field orientation="row" label="Start's color">
        {/* Each move of a drag folds into one entry; the drag's end seals it, so the next drag starts its own. */}
        <Slider
          className="boxes-color"
          min={0} max={BOX_COLORS.length - 1} step={1}
          thumbs={[{ value: color, valueText: BOX_COLORS[color] }]}
          onInput={([thumb]) => setBoxColor(scene, ID.start, BOX_COLORS[thumb.value])}
          onChange={() => scene.history.seal()}
        />
      </Field>
    </Toolbar>
  );
}

interface FileBarProps {
  orientation: BarOrientation;
  prefs: BoxesPrefs;
  /** The grid's spacing, which the document holds. */
  spacing: number;
  onSpacing(next: number): void;
  /** What the last Open or paste reported. */
  status: string;
}

/** Save and Open, the grid's spacing, the preferences, the color mode, and the status line. */
export function FileBar({ orientation, prefs, spacing, onSpacing, status }: FileBarProps) {
  // The mode is a preference: this control, the View menu's rows, and the preferences dialog edit the one leaf.
  const [mode, setMode] = usePref(prefs, 'appearance.mode');
  return (
    <Toolbar id="file" orientation={orientation}>
      {/* Save and Open are commands, so these buttons name them as the File menu's rows do. */}
      <ActionButton id={COMMANDS.save} />
      <ActionButton id={COMMANDS.open} />
      <GridField spacing={spacing} onSpacing={onSpacing} />
      <PrefsButton prefs={prefs} />
      {/* The kit's switch for it: system, light, or dark, each a glyph from the kit's table. */}
      <ColorModeControl value={mode} onChange={setMode} />
      {/* What the last Open did: last in its row, so its changing words move nothing. */}
      <Bar.Readout muted>
        <output aria-label="File status">{status}</output>
      </Bar.Readout>
    </Toolbar>
  );
}
