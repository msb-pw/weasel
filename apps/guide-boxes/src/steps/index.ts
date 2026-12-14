import type { ComponentType } from 'react';

/** One chapter's step of Boxes. `load` imports the step when the page shows it, so the page holds one step's code
 *  and one step's stylesheet: the steps share their class names, and a later step's rules would repaint an earlier
 *  one. */
export interface Step {
  chapter: number;
  title: string;
  load: () => Promise<ComponentType>;
  /** A small app of its own, for a chapter whose example is off the Boxes line. */
  side?: boolean;
}

/** Each chapter's step, in book order. Every step is the whole app as that chapter leaves it, except a `side` one.
 *  The step after a side example carries on from the last step that is not one. */
export const STEPS: readonly Step[] = [
  { chapter: 2, title: 'A scene and a canvas', load: () => import('./02-scene/Boxes').then((m) => m.Boxes) },
  { chapter: 3, title: 'Where things are', load: () => import('./03-view/Boxes').then((m) => m.Boxes) },
  { chapter: 4, title: 'Painting', load: () => import('./04-paint/Boxes').then((m) => m.Boxes) },
  { chapter: 5, title: 'The scene tree', load: () => import('./05-tree/Boxes').then((m) => m.Boxes) },
  { chapter: 6, title: 'Ops', load: () => import('./06-ops/Boxes').then((m) => m.Boxes) },
  { chapter: 7, title: 'History and undo', load: () => import('./07-history/Boxes').then((m) => m.Boxes) },
  { chapter: 8, title: 'Selection and groups', load: () => import('./08-selection/Boxes').then((m) => m.Boxes) },
  { chapter: 9, title: 'Actions', load: () => import('./09-actions/Boxes').then((m) => m.Boxes) },
  { chapter: 10, title: 'Deps and the adapter', load: () => import('./10-deps/Boxes').then((m) => m.Boxes) },
  { chapter: 11, title: 'Saving and loading', load: () => import('./11-save/Boxes').then((m) => m.Boxes) },
  { chapter: 12, title: 'Gestures', load: () => import('./12-gestures/Boxes').then((m) => m.Boxes) },
  {
    chapter: 13, title: 'Bindings and the dispatcher',
    load: () => import('./13-bindings/Boxes').then((m) => m.Boxes),
  },
  { chapter: 14, title: 'Drags and previews', load: () => import('./14-drags/Boxes').then((m) => m.Boxes) },
  { chapter: 15, title: 'Keys, scopes, and keymaps', load: () => import('./15-keys/Boxes').then((m) => m.Boxes) },
  { chapter: 16, title: 'Tools', load: () => import('./16-tools/Boxes').then((m) => m.Boxes) },
  { chapter: 17, title: 'Presets and contributions', load: () => import('./17-presets/Boxes').then((m) => m.Boxes) },
  {
    chapter: 18, title: 'Picking, affordances, and cursors',
    load: () => import('./18-picking/Boxes').then((m) => m.Boxes),
  },
  {
    chapter: 19, title: 'Snapping, guides, and measuring',
    load: () => import('./19-snapping/Boxes').then((m) => m.Boxes),
  },
  { chapter: 20, title: 'Schemas and stores', load: () => import('./20-schemas/Boxes').then((m) => m.Boxes) },
  { chapter: 21, title: 'One schema, every surface', load: () => import('./21-surfaces/Boxes').then((m) => m.Boxes) },
  { chapter: 22, title: 'The editing presets', load: () => import('./22-editing/Boxes').then((m) => m.Boxes) },
  {
    chapter: 23, title: 'Containers, layout, and pages',
    load: () => import('./23-containers/Boxes').then((m) => m.Boxes),
  },
  { chapter: 24, title: 'Paths', load: () => import('./24-paths/Paths').then((m) => m.Paths), side: true },
  {
    chapter: 25, title: 'Nodes that follow other nodes',
    load: () => import('./25-followers/Boxes').then((m) => m.Boxes),
  },
  { chapter: 26, title: 'Text', load: () => import('./26-text/Boxes').then((m) => m.Boxes) },
  {
    chapter: 27, title: 'Clipboard, drop, and paste',
    load: () => import('./27-clipboard/Boxes').then((m) => m.Boxes),
  },
  { chapter: 28, title: 'Menus and commands', load: () => import('./28-menus/Boxes').then((m) => m.Boxes) },
  {
    chapter: 29, title: 'Modes and capabilities', side: true,
    load: () => import('./29-modes/Modes').then((m) => m.Modes),
  },
  { chapter: 30, title: 'The UI kit', load: () => import('./30-kit/Boxes').then((m) => m.Boxes) },
  { chapter: 31, title: 'Themes, icons, and cursors', load: () => import('./31-themes/Boxes').then((m) => m.Boxes) },
  { chapter: 32, title: 'The editor frame', load: () => import('./32-editor/Boxes').then((m) => m.Boxes) },
  {
    chapter: 33, title: 'Instruments and trials', side: true,
    load: () => import('./33-routing-lab/RoutingLab').then((m) => m.RoutingLab),
  },
  {
    chapter: 34, title: 'Lab pages, annotations, and presenting', side: true,
    load: () => import('./34-lab-pages/RoutingLab').then((m) => m.RoutingLab),
  },
  { chapter: 35, title: 'Forge: a workshop for components', load: () => import('./35-forge/Boxes').then((m) => m.Boxes) },
  { chapter: 36, title: 'Large scenes', load: () => import('./36-large/Boxes').then((m) => m.Boxes) },
  { chapter: 37, title: 'More than one view', side: true, load: () => import('./37-views/Views').then((m) => m.Views) },
  { chapter: 38, title: 'Documents and editing sessions', side: true, load: () => import('./38-sessions/Sessions').then((m) => m.Sessions) },
  { chapter: 39, title: 'The renderer', side: true, load: () => import('./39-renderer/Shading').then((m) => m.Shading) },
  { chapter: 40, title: 'Export, print, and rendering off screen', load: () => import('./40-export/Boxes').then((m) => m.Boxes) },
  { chapter: 41, title: 'Time and the animator', side: true, load: () => import('./41-motion/Motion').then((m) => m.Motion) },
  { chapter: 42, title: 'Animating a scene', side: true, load: () => import('./42-scene-motion/SceneMotion').then((m) => m.SceneMotion) },
  { chapter: 43, title: 'Clips, rigs, and skins', side: true, load: () => import('./43-rig/Walk').then((m) => m.Walk) },
  { chapter: 44, title: 'Sound', side: true, load: () => import('./44-sound/Sound').then((m) => m.Sound) },
  { chapter: 45, title: '3D', side: true, load: () => import('./45-3d/Room').then((m) => m.Room) },
];
