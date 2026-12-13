import { useEffect, useMemo, useState } from 'react';
import {
  BETWEEN_GESTURES, HOME_VIEW, SceneCanvas, WeaselProvider, asNodeId, createPagesLayer, defaultCommitAdapter, defineAction,
  fitViewToPage, key, nodeShapesOf, useAction, useDepSource, useScene, useYoke, zoomAt, type ActionsProp, type AddNodeSpec, type NodeId,
  type Paint, type PlacedPage, type RectPose, type SceneCanvasApi, type SceneCanvasSelectTool,
} from '@weasel-js/core';
import { clampMinSize, useSelection } from '@weasel-js/editing';
import { align, delete as del, duplicate, group, insert, move, nudge, outline, resize } from '@weasel-js/editing/presets';
import { createGridLayer } from '@weasel-js/guides';
import { ActionButton } from './ActionButton';
import { ARRANGE } from './arrange';
import { ACTIONS } from './bindings';
import { BoxInsert } from './BoxInsert';
import { BOX_PAINTER, GROUP_BORDER, LABEL_PAINTER, type BoxesData } from './drawBox';
import { BOX_COLORS, ROW_SLOTS, addBox, addedBoxesOf, colorIndexOf, recolor, setBoxColor } from './edits';
import { openFromFile, saveToFile } from './file';
import { DispatchLog } from './DispatchLog';
import { HistoryPanel } from './HistoryPanel';
import { KeymapPanel } from './KeymapPanel';
import { moveBoxesAction } from './move';
import { PageCaption } from './PageCaption';
import { paintAction } from './paint';
import { SelectionList, listedOf } from './SelectionList';
import { ToolPalette } from './ToolPalette';
import { BOXES_TOOLS, TOOLS } from './tools';
import { TreePanel } from './TreePanel';
import './Boxes.css';

/** The canvas's size in CSS pixels. */
export const CANVAS = { width: 560, height: 320 };
/** The overview's size in CSS pixels: a second canvas on the same scene, showing the whole page. */
const OVERVIEW = { width: 240, height: 130 };
/** The page: a sheet 600 by 300 world units, its top-left corner at the world origin. */
export const PAGE: PlacedPage = { id: 'page-1', index: 0, x: 0, y: 0, width: 600, height: 300 };
/** How far the view may pan: the page with 200 world units around it. */
const PAN_LIMIT = { x: -200, y: -200, width: 1000, height: 700 };
/** How far the buttons may zoom: 25% to 400%. */
const ZOOM_LIMITS = { min: 0.25, max: 4 };
/** The screen point the zoom buttons zoom about: the canvas's center. */
const CENTER = { x: CANVAS.width / 2, y: CANVAS.height / 2 };
/** The last box's fill: a gradient across the box, left to right, in `'bounds'` units so it moves with it. */
const DONE_FILL: Paint = {
  kind: 'linear-gradient',
  from: { x: 0, y: 0.5 },
  to: { x: 1, y: 0.5 },
  stops: [{ offset: 0, color: '#fdd0a2' }, { offset: 1, color: '#fd8d3c' }],
  units: 'bounds',
};
/** The view that shows the whole page. */
const FIT = fitViewToPage(PAGE, CANVAS, HOME_VIEW) ?? HOME_VIEW;
const OVERVIEW_FIT = fitViewToPage(PAGE, OVERVIEW, HOME_VIEW) ?? HOME_VIEW;

const pageLayer = createPagesLayer([PAGE], { fill: '#ffffff' });
/** The document value holding the grid's spacing in world units. It saves with the file and undoes with the rest. */
const GRID_KEY = 'boxes:grid';
/** The spacings the Grid menu offers, and the one a new document starts with. */
const GRID_SPACINGS = [10, 20, 50];
const FIRST_GRID = 20;
/** What each canvas does beyond drawing: outline the selection, register the kit's actions for deleting,
 *  duplicating, grouping, nudging, and aligning it, and offer the kit's `insert` action and dep to a tool that binds it. */
const FEATURES = [outline, del, duplicate, group, nudge, align, insert];

/** Which move a drag runs: Boxes' own action, or the kit's move and resize presets. */
type Mover = 'own' | 'kit';
/** Boxes' own move, registered beside Chapter 13's actions. */
const OWN_ACTIONS: ActionsProp = { ...ACTIONS, 'boxes.move': moveBoxesAction };
/** The kit's move and resize, turned on as presets: `move` drags a body, and `resize` draws handles and binds them. */
const KIT_FEATURES = [...FEATURES, move, resize];
/** The kit's resize holds a box to at least 60 by 40: a behavior folded into every frame of the drag. */
const DRAG_OPTIONS: SceneCanvasSelectTool<RectPose> = {
  resize: { behaviors: [clampMinSize({ minWidth: 60, minHeight: 40 })] },
};

/** The scene's layers, bottom first. */
export type BoxesLayer = 'backdrop' | 'boxes';
/** The backdrop's color. */
export const BACKDROP = '#eef2f7';
/** How far one press of "Turn group" turns it: 15 degrees. */
const TURN = Math.PI / 12;
/** The most undo entries Boxes keeps. A push past it drops the oldest. */
const HISTORY_LIMIT = 20;
/** The color Paint starts with: a pale yellow no box opens in. */
const FIRST_PAINT = '#ffeda0';

/** A box's label: a child that fills its box, so its pose is the box's own corner and size, in the box's frame. */
const label = (parent: NodeId, text: string): AddNodeSpec<BoxesData, BoxesLayer> => ({
  id: asNodeId(`${parent}-label`), parent, kind: 'mark', layer: 'boxes', pickable: false,
  pose: { x: 0, y: 0, width: 120, height: 80 }, data: { role: 'label', text },
});

/** Node ids are branded strings: `asNodeId` makes one from a name the app chooses. */
const ID = {
  backdrop: asNodeId('backdrop'), start: asNodeId('start'), group: asNodeId('group'),
  work: asNodeId('work'), done: asNodeId('done'),
};

/** A provider above the app, so the buttons outside the canvas reach the actions the canvas registers. */
export function Boxes() {
  return <WeaselProvider><BoxesEditor /></WeaselProvider>;
}

function BoxesEditor() {
  const scene = useScene<BoxesData, BoxesLayer>({
    systemLayers: [{ id: 'backdrop', locked: true }, { id: 'boxes' }],
    historyLimit: HISTORY_LIMIT,
    doc: { [GRID_KEY]: FIRST_GRID },
    initial: [
      { id: ID.backdrop, kind: 'mark', layer: 'backdrop', pose: { x: 20, y: 20, width: 560, height: 140 }, data: { role: 'backdrop', fill: { paint: { color: BACKDROP } } } },
      { id: ID.start, kind: 'mark', layer: 'boxes', pose: { x: 40, y: 40, width: 120, height: 80 }, data: { role: 'box', fill: { paint: { color: '#9ecae1' } }, stroke: { paint: { color: '#3182bd' }, width: 2 } } },
      label(ID.start, 'Start'),
      // The group's pose is a frame: its members' poses below are relative to its corner, at (210, 30).
      { id: ID.group, kind: 'group', layer: 'boxes', pose: { x: 210, y: 30, width: 320, height: 100 }, data: { role: 'group', border: GROUP_BORDER } },
      { id: ID.work, parent: ID.group, kind: 'mark', layer: 'boxes', pose: { x: 10, y: 10, width: 120, height: 80 }, data: { role: 'box', fill: { paint: { color: '#a1d99b' } }, stroke: { paint: { color: '#31a354' }, width: 2 } } },
      label(ID.work, 'Work'),
      { id: ID.done, parent: ID.group, kind: 'mark', layer: 'boxes', pose: { x: 190, y: 10, width: 120, height: 80 }, data: { role: 'box', fill: { paint: DONE_FILL }, stroke: { paint: { color: '#e6550d' }, width: 2, dash: [6, 4] } } },
      label(ID.done, 'Done'),
    ],
  });
  useEffect(() => {
    const shapes = nodeShapesOf(scene);
    const disposers = [shapes.register(BOX_PAINTER), shapes.register(LABEL_PAINTER)];
    return () => disposers.forEach((dispose) => dispose());
  }, [scene]);
  // A restored entry's ops that wrote no scene state, such as a selection change, apply through this adapter.
  useEffect(() => {
    const adapter = defaultCommitAdapter(scene);
    scene.setHistoryAdapter(() => adapter);
    return () => scene.setHistoryAdapter(null);
  }, [scene]);
  // The grid reads its spacing from the document: a line every `spacing` world units, a darker one every fifth.
  const spacing = scene.doc.get<number>(GRID_KEY) ?? FIRST_GRID;
  const gridLayer = useMemo(() => createGridLayer({ spacing, accentEvery: 5, bounds: () => PAGE }), [spacing]);
  const setSpacing = (next: number) => scene.batch('Grid', () => scene.doc.set(GRID_KEY, next));
  const [fileStatus, setFileStatus] = useState('');
  const open = () => void openFromFile(scene).then(setFileStatus);
  // The scene's own selection, which undo restores. A range walks the list's rows.
  const selection = useSelection({ scene, mode: 'multiple', order: () => listedOf(scene).map((n) => n.id) });
  // Boxes' own action: declared once, registered for this component's lifetime, refusing with a reason.
  const addBoxAction = useMemo(() => defineAction({
    id: 'boxes.addBox',
    label: 'Add box',
    // B adds a box, between gestures only, so a key pressed mid-drag cannot change what the drag is moving.
    defaultBinding: [{ spec: { ...key('B'), phase: BETWEEN_GESTURES }, opts: { id: 'boxes.addBox.key' } }],
    invoker: { timing: 'immediate', run: () => addBox(scene) },
    enabled: () => addedBoxesOf(scene).length < ROW_SLOTS || 'The row is full',
  }), [scene]);
  useAction(addBoxAction);
  // The app owns the current color. Publishing it as a dep lets an action read it by name, fresh on each run.
  const [paintColor, setPaintColor] = useState(FIRST_PAINT);
  useDepSource('boxes.color', () => paintColor);
  useAction(paintAction);
  const [canvas, setCanvas] = useState<SceneCanvasApi | null>(null);
  // Both canvases join one yoke, so they have one active tool between them.
  const yoke = useYoke();
  const [mover, setMover] = useState<Mover>('kit');
  const zoomBy = (factor: number) => canvas?.setView((view) => zoomAt(view, CENTER, factor, ZOOM_LIMITS));
  const fit = () => canvas?.setView((view) => fitViewToPage(PAGE, CANVAS, view) ?? view);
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
  const color = colorIndexOf(scene, ID.start);
  return (
    <div>
      <div className="boxes-toolbar">
        <button type="button" onClick={() => zoomBy(1.25)}>Zoom in</button>
        <button type="button" onClick={() => zoomBy(1 / 1.25)}>Zoom out</button>
        <button type="button" onClick={fit}>Fit page</button>
        <button type="button" onClick={() => canvas?.setView(HOME_VIEW)}>100%</button>
        <button type="button" disabled={!hasGroup} onClick={moveGroup}>Move group</button>
        <button type="button" disabled={!hasGroup} onClick={turnGroup}>Turn group</button>
      </div>
      <div className="boxes-toolbar">
        <ActionButton id="boxes.addBox" />
        <ActionButton id="delete" />
        <ActionButton id="duplicate" />
        <button type="button" onClick={() => recolor(scene)}>Recolor</button>
        <ActionButton id="group" />
        <ActionButton id="ungroup" />
        <ActionButton id="nudge.right" params={{ magnitude: 'big' }} label="Nudge right 10" />
      </div>
      <div className="boxes-toolbar">
        <ActionButton id="undo" />
        <ActionButton id="redo" />
        <label className="boxes-color">
          Start&apos;s color
          {/* Each step of a drag folds into one entry; letting go seals it, so the next drag starts its own. */}
          <input
            type="range" min={0} max={BOX_COLORS.length - 1} step={1} value={Math.max(color, 0)}
            onChange={(e) => setBoxColor(scene, ID.start, BOX_COLORS[Number(e.target.value)])}
            onPointerUp={() => scene.history.seal()}
            onKeyUp={() => scene.history.seal()}
          />
        </label>
        <ActionButton id="boxes.paint" />
        <label className="boxes-color">
          Paint color
          <input type="color" value={paintColor} onChange={(e) => setPaintColor(e.target.value)} />
        </label>
      </div>
      <div className="boxes-toolbar">
        <button type="button" onClick={() => saveToFile(scene)}>Save</button>
        <button type="button" onClick={open}>Open</button>
        <label className="boxes-color">
          Grid
          <select value={spacing} onChange={(e) => setSpacing(Number(e.target.value))}>
            {GRID_SPACINGS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <output className="boxes-file-status" aria-label="File status">{fileStatus}</output>
        <label className="boxes-color">
          Drag with
          <select value={mover} onChange={(e) => setMover(e.target.value as Mover)}>
            <option value="kit">the kit&apos;s move and resize</option>
            <option value="own">Boxes&apos; own move</option>
          </select>
        </label>
      </div>
      <div className="boxes-body">
        <div className="boxes-main">
          <ToolPalette set={BOXES_TOOLS} />
          <div className="boxes-stage">
            {/* Boxes is the page's canvas, so it takes the keys on mount, and only it has the Arrange keymap. Its child
                covers the kit's `insert` dep with Boxes' own. */}
            <SceneCanvas
              ref={setCanvas}
              className="boxes-workspace"
              width={CANVAS.width}
              height={CANVAS.height}
              scene={scene}
              selection={selection}
              features={mover === 'kit' ? KIT_FEATURES : FEATURES}
              actions={mover === 'kit' ? ACTIONS : OWN_ACTIONS}
              selectTool={DRAG_OPTIONS}
              defaultView={FIT}
              viewBounds={PAN_LIMIT}
              layers={{
                grid: { layer: gridLayer },
                page: { layer: pageLayer, before: 'grid' },
              }}
              claimKeys
              ambient={ARRANGE}
              yoke={yoke}
              tools={TOOLS}
              defaultActiveTool="select"
            >
              <KeymapPanel />
              <BoxInsert scene={scene} />
            </SceneCanvas>
            <PageCaption canvas={canvas} page={PAGE} />
          </div>
          <DispatchLog />
        </div>
        <div className="boxes-side">
          {/* A second canvas: an input scope of its own, with the scene, selection, history, and active tool shared. */}
          <div aria-label="Overview" role="group">
            <SceneCanvas
              className="boxes-workspace"
              width={OVERVIEW.width}
              height={OVERVIEW.height}
              scene={scene}
              selection={selection}
              features={FEATURES}
              actions={ACTIONS}
              defaultView={OVERVIEW_FIT}
              layers={{ page: { layer: pageLayer } }}
              yoke={yoke}
              tools={TOOLS}
              defaultActiveTool="select"
            >
              <BoxInsert scene={scene} />
            </SceneCanvas>
          </div>
          <SelectionList scene={scene} selection={selection} />
          <TreePanel scene={scene} />
          <HistoryPanel scene={scene} />
        </div>
      </div>
    </div>
  );
}
