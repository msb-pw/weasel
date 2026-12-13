import type { ReactNode } from 'react';
import type { Scene } from '@weasel-js/core';
import { EDITOR_ACTIONS } from '@weasel-js/editor';
import { usePref } from '@weasel-js/prefs/react';
import { Bar, type BarOrientation } from '@weasel-js/ui/components/Bar';
import { ColorField } from '@weasel-js/ui/components/ColorField';
import { ColorModeControl } from '@weasel-js/ui/components/ColorModeControl';
import { Field } from '@weasel-js/ui/components/Field';
import { Slider } from '@weasel-js/ui/components/Slider';
import type { DockBar } from '@weasel-js/ui/components/ToolbarDock';
import { icon } from '../../icons.gen';
import { ActionButton } from './ActionButton';
import type { BoxesLayer } from './Boxes';
import { ID } from './document';
import type { BoxesData } from './drawBox';
import { BOX_COLORS, colorIndexOf, setBoxColor } from './edits';
import { GridField } from './GridField';
import type { BoxesPrefs } from './prefs';
import { DOCKS, TOOLBARS, type ToolbarId } from './shell';

type BoxesScene = Scene<BoxesData, BoxesLayer>;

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

/** Zooming and fitting the main canvas: the glyphs of the View menu's rows, which run the same actions. Going to a
 *  page and adding one are the page strip's and the Page menu's. */
export function ViewBar({ orientation }: { orientation: BarOrientation }) {
  return (
    <Toolbar id="view" orientation={orientation}>
      <ActionButton id="boxes.zoomIn" />
      <ActionButton id="boxes.zoomOut" />
      <ActionButton id="boxes.fitPage" />
      <ActionButton id="boxes.actualSize" />
    </Toolbar>
  );
}

interface EditBarProps {
  orientation: BarOrientation;
  /** The color Paint fills with, which the app owns. */
  color: string;
  onColor(next: string): void;
}

/** The actions that edit the scene reached for most, each a glyph that finds its action by id, and the paint color. */
export function EditBar({ orientation, color, onColor }: EditBarProps) {
  return (
    <Toolbar id="edit" orientation={orientation}>
      <Bar.Group>
        <ActionButton id="boxes.addBox" />
        <ActionButton id="duplicate" />
        <ActionButton id="delete" />
      </Bar.Group>
      {/* The kit's clipboard actions, on since Chapter 17 and refusing until Chapter 27 gave them a clipboard. */}
      <Bar.Group>
        <ActionButton id="clipboard.cut" />
        <ActionButton id="clipboard.copy" />
        <ActionButton id="clipboard.paste" />
      </Bar.Group>
      <Bar.Group>
        <ActionButton id="group" />
        <ActionButton id="ungroup" />
        <ActionButton
          id="nudge.right" params={{ magnitude: 'big' }} label="Nudge right 10" icon={icon('ui:arrowRight')}
        />
      </Bar.Group>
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
      <Bar.Group>
        <ActionButton id="undo" />
        <ActionButton id="redo" />
      </Bar.Group>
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
  /** What the last New, Open, or paste reported. */
  status: string;
}

/** New, Open, Save, and Preferences, the grid's spacing, the color mode, and the status line. */
export function FileBar({ orientation, prefs, spacing, onSpacing, status }: FileBarProps) {
  // The mode is a preference: this control, the View menu's rows, and the preferences dialog edit the one leaf.
  const [mode, setMode] = usePref(prefs, 'appearance.mode');
  return (
    <Toolbar id="file" orientation={orientation}>
      {/* The File menu's commands, so these glyphs name them as its rows do, and show their keys. */}
      <Bar.Group>
        <ActionButton id="boxes.new" />
        <ActionButton id="boxes.open" />
        <ActionButton id="boxes.save" />
        {/* The frame's command, which opens the frame's dialog: this button, the File menu's row, and Mod+, run it. */}
        <ActionButton id={EDITOR_ACTIONS.preferences} />
      </Bar.Group>
      <GridField spacing={spacing} onSpacing={onSpacing} />
      {/* The kit's switch for it: system, light, or dark, each a glyph from the kit's table. */}
      <ColorModeControl value={mode} onChange={setMode} />
      {/* What the last New or Open did: last in its row, so its changing words move nothing. */}
      <Bar.Readout muted>
        <output aria-label="File status">{status}</output>
      </Bar.Readout>
    </Toolbar>
  );
}
