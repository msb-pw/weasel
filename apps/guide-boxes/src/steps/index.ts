import type { ComponentType } from 'react';
import { Boxes as Scene } from './02-scene/Boxes';
import { Boxes as View } from './03-view/Boxes';
import { Boxes as Paint } from './04-paint/Boxes';
import { Boxes as Tree } from './05-tree/Boxes';
import { Boxes as Ops } from './06-ops/Boxes';
import { Boxes as History } from './07-history/Boxes';
import { Boxes as Selection } from './08-selection/Boxes';
import { Boxes as Actions } from './09-actions/Boxes';
import { Boxes as Deps } from './10-deps/Boxes';
import { Boxes as Save } from './11-save/Boxes';
import { Boxes as Gestures } from './12-gestures/Boxes';
import { Boxes as Bindings } from './13-bindings/Boxes';
import { Boxes as Drags } from './14-drags/Boxes';
import { Boxes as Keys } from './15-keys/Boxes';
import { Boxes as Tools } from './16-tools/Boxes';
import { Boxes as Presets } from './17-presets/Boxes';
import { Boxes as Picking } from './18-picking/Boxes';
import { Boxes as Snapping } from './19-snapping/Boxes';
import { Boxes as Schemas } from './20-schemas/Boxes';
import { Boxes as Surfaces } from './21-surfaces/Boxes';
import { Boxes as Editing } from './22-editing/Boxes';
import { Boxes as Containers } from './23-containers/Boxes';
import { Paths } from './24-paths/Paths';
import { Boxes as Followers } from './25-followers/Boxes';
import { Boxes as RichText } from './26-text/Boxes';
import { Boxes as Clipboard } from './27-clipboard/Boxes';
import { Boxes as Menus } from './28-menus/Boxes';
import { Modes } from './29-modes/Modes';

/** Each chapter's step of Boxes, in book order. Every step is the whole app as that chapter leaves it, except a
 *  `side` one: a small app of its own for a chapter whose example is off the Boxes line. The step after a side
 *  example carries on from the last step that is not one. */
export const STEPS: readonly { chapter: number; title: string; App: ComponentType; side?: boolean }[] = [
  { chapter: 2, title: 'A scene and a canvas', App: Scene },
  { chapter: 3, title: 'Where things are', App: View },
  { chapter: 4, title: 'Painting', App: Paint },
  { chapter: 5, title: 'The scene tree', App: Tree },
  { chapter: 6, title: 'Ops', App: Ops },
  { chapter: 7, title: 'History and undo', App: History },
  { chapter: 8, title: 'Selection and groups', App: Selection },
  { chapter: 9, title: 'Actions', App: Actions },
  { chapter: 10, title: 'Deps and the adapter', App: Deps },
  { chapter: 11, title: 'Saving and loading', App: Save },
  { chapter: 12, title: 'Gestures', App: Gestures },
  { chapter: 13, title: 'Bindings and the dispatcher', App: Bindings },
  { chapter: 14, title: 'Drags and previews', App: Drags },
  { chapter: 15, title: 'Keys, scopes, and keymaps', App: Keys },
  { chapter: 16, title: 'Tools', App: Tools },
  { chapter: 17, title: 'Presets and contributions', App: Presets },
  { chapter: 18, title: 'Picking, affordances, and cursors', App: Picking },
  { chapter: 19, title: 'Snapping, guides, and measuring', App: Snapping },
  { chapter: 20, title: 'Schemas and stores', App: Schemas },
  { chapter: 21, title: 'One schema, every surface', App: Surfaces },
  { chapter: 22, title: 'The editing presets', App: Editing },
  { chapter: 23, title: 'Containers, layout, and pages', App: Containers },
  { chapter: 24, title: 'Paths', App: Paths, side: true },
  { chapter: 25, title: 'Nodes that follow other nodes', App: Followers },
  { chapter: 26, title: 'Text', App: RichText },
  { chapter: 27, title: 'Clipboard, drop, and paste', App: Clipboard },
  { chapter: 28, title: 'Menus and commands', App: Menus },
  { chapter: 29, title: 'Modes and capabilities', App: Modes, side: true },
];
