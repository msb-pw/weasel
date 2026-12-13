import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type CSSProperties } from 'react';
import {
  BETWEEN_GESTURES, HOME_VIEW, SceneCanvas, WeaselProvider, addPage, adjacentPage, createPagesLayer,
  createToolOptionValues, defaultCommitAdapter, defineAction, fitViewToBounds, isPageStructure, key, nextPageId,
  pagesBounds, pagesOf, useAction, useDepSource, useMenus, useYoke, zoomAt,
  type PasteOmission, type PlacedPage, type RectPose, type SceneCanvasApi, type SceneCanvasIngestion,
  type SceneCanvasSelectTool,
} from '@weasel-js/core';
import { clampMinSize, useSelection } from '@weasel-js/editing';
import * as presets from '@weasel-js/editing/presets';
import { createGridPreset, createSpacingHintsPreset } from '@weasel-js/guides';
import { usePref, usePrefGroup } from '@weasel-js/prefs/react';
import { Bar } from '@weasel-js/ui/components/Bar';
import { Button } from '@weasel-js/ui/components/Button';
import { ColorField } from '@weasel-js/ui/components/ColorField';
import { Field } from '@weasel-js/ui/components/Field';
import { KeymapHint } from '@weasel-js/ui/components/KeymapHint';
import { ContextMenuHost } from '@weasel-js/ui/components/Menu';
import { ResizeHandle } from '@weasel-js/ui/components/ResizeHandle';
import { Sidebar } from '@weasel-js/ui/components/Sidebar';
import { SidebarPanel } from '@weasel-js/ui/components/SidebarPanel';
import { Slider } from '@weasel-js/ui/components/Slider';
import { ActiveToolOptionsBar } from '@weasel-js/ui/components/ToolOptionsBar';
import { ToolPalette } from '@weasel-js/ui/components/ToolPalette';
import { LastOperationPanel } from '@weasel-js/ui-canvas/components/LastOperationPanel';
import { SelectionPanel } from '@weasel-js/ui-canvas/components/inspector/SelectionPanel';
import { Rulers } from '@weasel-js/ui-canvas/components/Rulers';
import { kitIcons } from '@weasel-js/ui-canvas/kit-icons';
import { ActionButton } from './ActionButton';
import { ARRANGE } from './arrange';
import { BoxesMenuBar } from './BoxesMenuBar';
import { omissionNote, useBoxesClipboard } from './clipboard';
import { COMMANDS, Commands } from './Commands';
import { FIRST_GRID, GRID_KEY, ID, PAGE_SIZE, createBoxesScene } from './document';
import { BOX_COLORS, addBox, canAddBox, colorIndexOf, recolor, setBoxColor } from './edits';
import { DispatchLog } from './DispatchLog';
import { GridField } from './GridField';
import { HistoryPanel } from './HistoryPanel';
import { CONTEXT_MENUS } from './menus';
import { PageCaption } from './PageCaption';
import { shownPage, usePlacedPages, viewForPage } from './pages';
import { paintAction } from './paint';
import { useBoxesPrefs, useSideWidth } from './prefs';
import { PrefsButton } from './PrefsButton';
import { boxesPreset } from './preset';
import { DOCUMENT_UNITS, useRulers } from './rulers';
import { SelectionList, listedOf } from './SelectionList';
import { StencilPalette } from './StencilPalette';
import { StylePanel } from './StylePanel';
import { BOXES_TOOLS } from './tools';
import { TreePanel } from './TreePanel';
import './Boxes.css';

/** The canvas's size in CSS pixels. */
export const CANVAS = { width: 560, height: 320 };
/** The overview's size in CSS pixels: a second canvas on the same scene, showing every page. */
const OVERVIEW = { width: 240, height: 130 };
/** How far past the pages the view may pan, in world units. */
const PAN_MARGIN = 200;
/** Where the grid is drawn in a document with no pages: one page's rect at the world origin. */
const NO_PAGES = { x: 0, y: 0, ...PAGE_SIZE };
/** How far the buttons may zoom: 25% to 400%. */
const ZOOM_LIMITS = { min: 0.25, max: 4 };
/** The screen point the zoom buttons zoom about: the canvas's center. */
const CENTER = { x: CANVAS.width / 2, y: CANVAS.height / 2 };
/** The paper's color. */
const PAPER = '#ffffff';
/** Snapping to the other boxes, lanes, and groups: lines through their edges and centers, and the gaps already
 *  between them. Holding Alt over one measures its distance from the selection. The backdrop, links, and the pages
 *  offer nothing. */
const ALIGNMENT = createSpacingHintsPreset({
  align: true,
  filter: (node) => {
    const role = (node.data as { role?: string } | undefined)?.role;
    return role === 'box' || role === 'lane' || (node.kind === 'group' && !isPageStructure(node));
  },
});
/** The snap settings with snapping on and off. Off, no source answers, as though Ctrl were held. */
const SNAP_ON = { enabled: true };
const SNAP_OFF = { enabled: false };
/** The kit's resize holds a box to at least 60 by 40: a behavior folded into every frame of the drag. */
const DRAG_OPTIONS: SceneCanvasSelectTool<RectPose> = {
  resize: { behaviors: [clampMinSize({ minWidth: 60, minHeight: 40 })] },
};

/** The scene's layers, bottom first. */
export type BoxesLayer = 'backdrop' | 'boxes';
/** How far one press of "Turn group" turns it: 15 degrees. */
const TURN = Math.PI / 12;
/** The color Paint starts with: a pale yellow no box opens in. */
const FIRST_PAINT = '#ffeda0';

/** A provider above the app, so the buttons outside the canvas reach the actions the canvas registers. It also
 *  mounts the registry of the kit's glyphs, where the kit's components look theirs up by name. */
export function Boxes() {
  return <WeaselProvider icons={kitIcons}><BoxesEditor /></WeaselProvider>;
}

function BoxesEditor() {
  // The scene is made once, pages and all, and this component renders again on each change to it: what `useScene`
  // does with the scene it makes.
  const [scene] = useState(createBoxesScene);
  useSyncExternalStore(scene.subscribe, scene.getVersion, scene.getVersion);
  // A restored entry's ops that wrote no scene state, such as a selection change, apply through this adapter.
  useEffect(() => {
    const adapter = defaultCommitAdapter(scene);
    scene.setHistoryAdapter(() => adapter);
    return () => scene.setHistoryAdapter(null);
  }, [scene]);
  // The grid's spacing is the document's: a line every `spacing` world units.
  const spacing = scene.doc.get<number>(GRID_KEY) ?? FIRST_GRID;
  const setSpacing = (next: number) => scene.batch('Grid', () => scene.doc.set(GRID_KEY, next));
  // The preferences, kept across reloads. Each hook re-renders this component when what it reads changes.
  const prefs = useBoxesPrefs();
  const [accentEvery] = usePref(prefs, 'grid.accentEvery');
  const [snap] = usePrefGroup(prefs, 'snap');
  const [showRulers] = usePref(prefs, 'rulers.visible');
  // The pages where the page run's layout put them, the paper drawn under them, and the box around them all.
  const pages = usePlacedPages(scene);
  const paper = useMemo(() => createPagesLayer(pages, { fill: PAPER }), [pages]);
  const run = useMemo(() => pagesBounds(pages) ?? NO_PAGES, [pages]);
  const panLimit = useMemo(() => ({
    x: run.x - PAN_MARGIN, y: run.y - PAN_MARGIN, width: run.width + 2 * PAN_MARGIN, height: run.height + 2 * PAN_MARGIN,
  }), [run]);
  // What each canvas does beyond drawing: every kit behavior, Boxes' own, alignment where the preferences ask for it,
  // and the grid, drawn across the pages and snapped to, a darker line every `accentEvery`. The main canvas adds its
  // rulers while the preferences show them. Boxes' preset includes the kit's text preset, so each canvas paints the
  // labels and has an editor of its own for them.
  const features = useMemo(
    () => [
      presets.draw, boxesPreset, ...(snap.toBoxes ? [ALIGNMENT] : []),
      createGridPreset({ spacing, accentEvery, bounds: () => run }),
    ],
    [spacing, accentEvery, snap.toBoxes, run],
  );
  const { rulers, preset: rulersPreset } = useRulers();
  const mainFeatures = useMemo(
    () => (showRulers ? [...features, rulersPreset] : features),
    [features, rulersPreset, showRulers],
  );
  // Where the tools' options are kept: one store both canvases tune their actions from and the options bar writes.
  const [toolOptions] = useState(createToolOptionValues);
  const [fileStatus, setFileStatus] = useState('');
  // What a paste left out goes to the status line, whichever way the paste came in.
  const reportOmitted = useCallback((omitted: PasteOmission[]) => setFileStatus(omissionNote(omitted)), []);
  // Boxes' clipboard, published above both canvases for Cut, Copy, and Paste to read by name.
  useBoxesClipboard(scene, reportOmitted);
  // Each canvas's share of what arrives. A paste from the system clipboard reports what it left out here.
  const ingestion = useMemo<SceneCanvasIngestion>(() => ({ clipboard: { onOmitted: reportOmitted } }), [reportOmitted]);
  // The scene's own selection, which undo restores. A range walks the list's rows.
  const selection = useSelection({ scene, mode: 'multiple', order: () => listedOf(scene).map((n) => n.id) });
  // Boxes' own action: declared once, registered for this component's lifetime, refusing with a reason.
  const addBoxAction = useMemo(() => defineAction({
    id: 'boxes.addBox',
    label: 'Add box',
    // B adds a box, between gestures only, so a key pressed mid-drag cannot change what the drag is moving.
    defaultBinding: [{ spec: { ...key('B'), phase: BETWEEN_GESTURES }, opts: { id: 'boxes.addBox.key' } }],
    invoker: { timing: 'immediate', run: () => addBox(scene) },
    enabled: () => canAddBox(scene),
  }), [scene]);
  useAction(addBoxAction);
  // The app owns the current color. Publishing it as a dep lets an action read it by name, fresh on each run.
  const [paintColor, setPaintColor] = useState(FIRST_PAINT);
  useDepSource('boxes.color', () => paintColor);
  useAction(paintAction);
  // Boxes' context menus, declared once, on the menu host both canvases share. Each canvas has had the action that
  // asks the host for one, `menu.context`, since Chapter 17's `presets.draw`.
  useMenus(CONTEXT_MENUS);
  const [canvas, setCanvas] = useState<SceneCanvasApi | null>(null);
  // Both canvases join one yoke, so they have one active tool between them.
  const yoke = useYoke();
  const zoomBy = (factor: number) => canvas?.setView((view) => zoomAt(view, CENTER, factor, ZOOM_LIMITS));
  // The view the canvas opens in: the first page, whole.
  const [opening] = useState(() => viewForPage(adjacentPage(pages, null, 1), CANVAS, HOME_VIEW));
  // Fits a page chosen from the one the canvas shows most of: that page itself, or the next in page order.
  const show = (pick: (shown: PlacedPage | null) => PlacedPage | null) => canvas?.setView(
    (view) => viewForPage(pick(shownPage(pages, view, CANVAS)), CANVAS, view),
  );
  const fit = () => show((shown) => shown);
  const nextPage = () => show((shown) => adjacentPage(pages, shown?.id ?? null, 1, { wrap: true }));
  // A page edit is one undo entry. The page run's layout places the new page after the last.
  const addNewPage = () => addPage(scene, { id: nextPageId(pagesOf(scene)?.pages ?? []), ...PAGE_SIZE });
  // The overview shows every page, and fits them again when the pages change.
  const [overview, setOverview] = useState<SceneCanvasApi | null>(null);
  useEffect(() => {
    overview?.setView((view) => fitViewToBounds(run, OVERVIEW, view) ?? view);
  }, [overview, run]);
  // The sidebar's width, which the seam beside it sets: a preference, so a reload keeps it.
  const side = useSideWidth(prefs);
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
    <div className="boxes">
      {/* Save, Open, the command palette, and the shortcut sheet, each registered as an action a row can name. */}
      <Commands scene={scene} onStatus={setFileStatus} />
      {/* File, Edit, Arrange, View, and Help, drawn from one schema. */}
      <BoxesMenuBar prefs={prefs} />
      {/* Draws whichever menu the host has open, wherever on the page it was asked for. */}
      <ContextMenuHost />
      <Bar label="View" wrap>
        <Button onClick={() => zoomBy(1.25)}>Zoom in</Button>
        <Button onClick={() => zoomBy(1 / 1.25)}>Zoom out</Button>
        <Button onClick={fit}>Fit page</Button>
        <Button onClick={() => canvas?.setView(HOME_VIEW)}>100%</Button>
        <Button onClick={nextPage}>Next page</Button>
        <Button onClick={addNewPage}>Add page</Button>
        <Button disabled={!hasGroup} onClick={moveGroup}>Move group</Button>
        <Button disabled={!hasGroup} onClick={turnGroup}>Turn group</Button>
      </Bar>
      <Bar label="Edit" wrap>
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
        <ColorField aria-label="Paint color" value={paintColor} onChange={setPaintColor} />
      </Bar>
      <Bar label="History" wrap>
        <ActionButton id="undo" />
        <ActionButton id="redo" />
        <Field orientation="row" label="Start's color">
          {/* Each move of a drag folds into one entry; the drag's end seals it, so the next drag starts its own. */}
          <Slider
            className="boxes-color"
            min={0} max={BOX_COLORS.length - 1} step={1}
            thumbs={[{ value: Math.max(color, 0), valueText: BOX_COLORS[Math.max(color, 0)] }]}
            onInput={([thumb]) => setBoxColor(scene, ID.start, BOX_COLORS[thumb.value])}
            onChange={() => scene.history.seal()}
          />
        </Field>
      </Bar>
      <Bar label="File" wrap>
        {/* Save and Open are commands now, so these buttons name them as the File menu's rows do. */}
        <ActionButton id={COMMANDS.save} />
        <ActionButton id={COMMANDS.open} />
        <GridField spacing={spacing} onSpacing={setSpacing} />
        <PrefsButton prefs={prefs} />
        {/* What the last Open did: last in its row, so its changing words move nothing. */}
        <Bar.Readout muted>
          <output aria-label="File status">{fileStatus}</output>
        </Bar.Readout>
      </Bar>
      <div className="boxes-body">
        <div className="boxes-main">
          {/* The kit's palette: a button for each tool in the set, from the tools the canvases in scope mount. */}
          <ToolPalette include={BOXES_TOOLS} orientation="horizontal" />
          {/* Box styles to carry onto a page. A click puts one in the middle of this canvas's view. */}
          <StencilPalette canvas={canvas} />
          <div className="boxes-stage">
            {/* Boxes is the page's canvas, so it takes the keys on mount, and only it has the Arrange keymap. The stage
                is positioned, and the text editor mounts its overlay there, over the label being edited. */}
            <SceneCanvas
              ref={setCanvas}
              className="boxes-workspace"
              width={CANVAS.width}
              height={CANVAS.height}
              scene={scene}
              selection={selection}
              features={mainFeatures}
              ingestion={ingestion}
              snap={snap.on ? SNAP_ON : SNAP_OFF}
              selectTool={DRAG_OPTIONS}
              defaultView={opening}
              viewBounds={panLimit}
              layers={{ page: { layer: paper, before: 'grid' } }}
              claimKeys
              ambient={ARRANGE}
              yoke={yoke}
              toolOptionValues={toolOptions}
            >
              {/* The kit's list of the open keymap's keys, docked in a corner of this canvas. */}
              <KeymapHint className="boxes-keymap" />
            </SceneCanvas>
            {/* The rulers' chrome, over the canvas's top and left edges; the canvas's entry takes the drags. */}
            {showRulers && <Rulers rulers={rulers} />}
            {pages.map((page) => <PageCaption key={page.id} canvas={canvas} page={page} />)}
            {/* The last command run with params, which a change here reruns in place: over a corner of the canvas. */}
            <LastOperationPanel className="boxes-last-operation" />
          </div>
          {/* The active tool's options, under the canvas so the canvas stays put as the bar comes and goes. */}
          <ActiveToolOptionsBar values={toolOptions} />
          <DispatchLog />
        </div>
        {/* The seam between the canvas and the panels: a drag or the arrow keys set the sidebar's width. */}
        <ResizeHandle invert {...side} aria-label="Resize panels" />
        <Sidebar side="right" aria-label="Panels" className="boxes-side" style={{ '--boxes-side': `${side.value}px` } as CSSProperties}>
          <SidebarPanel title="Overview">
            {/* A second canvas: an input scope of its own, with the scene, selection, history, and active tool shared.
                Its text editor mounts its overlay in the canvas's containing block, so this box is positioned. */}
            <div className="boxes-overview" aria-label="Overview" role="group">
              <SceneCanvas
                ref={setOverview}
                className="boxes-workspace"
                width={OVERVIEW.width}
                height={OVERVIEW.height}
                scene={scene}
                selection={selection}
                features={features}
                ingestion={ingestion}
                snap={snap.on ? SNAP_ON : SNAP_OFF}
                layers={{ page: { layer: paper, before: 'grid' } }}
                yoke={yoke}
                toolOptionValues={toolOptions}
              />
            </div>
          </SidebarPanel>
          <SidebarPanel title="Inspector">
            {/* The inspector: each selected node's kind names the property schema it draws, from the canvas's presets.
                Given the document's unit scope, it shows a length in the units the selection's containers declare. */}
            <div role="group" aria-label="Inspector">
              <SelectionPanel
                scene={scene}
                selection={selection}
                features={mainFeatures}
                units={DOCUMENT_UNITS}
                emptyState={<p className="boxes-empty">Nothing selected</p>}
              />
            </div>
          </SidebarPanel>
          <SidebarPanel title="Style">
            {/* The selected boxes' fill and stroke, each a whole paint edited through the kit's style actions. */}
            <StylePanel scene={scene} selection={selection} />
          </SidebarPanel>
          <SidebarPanel title="Boxes">
            <SelectionList scene={scene} selection={selection} pages={pages} />
          </SidebarPanel>
          <SidebarPanel title="Paint order">
            <TreePanel scene={scene} />
          </SidebarPanel>
          <SidebarPanel title="History">
            <HistoryPanel scene={scene} />
          </SidebarPanel>
        </Sidebar>
      </div>
    </div>
  );
}
