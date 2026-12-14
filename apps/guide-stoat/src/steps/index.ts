import type { ComponentType } from 'react';

/** One chapter's step of Stoat. `load` imports the step when the page shows it, so the page holds one step's code
 *  and one step's stylesheet: the steps share their class names, and a later step's rules would repaint an earlier
 *  one. */
export interface Step {
  chapter: number;
  title: string;
  load: () => Promise<ComponentType>;
  /** A small app of its own, for a chapter whose example is off the Stoat line. */
  side?: boolean;
}

/** Each chapter's step, in book order. Every step is the whole app as that chapter leaves it, except a `side` one.
 *  The step after a side example carries on from the last step that is not one. */
export const STEPS: readonly Step[] = [
  { chapter: 2, title: 'A scene and a canvas', load: () => import('./02-scene/Stoat').then((m) => m.Stoat) },
  { chapter: 3, title: 'Where things are', load: () => import('./03-view/Stoat').then((m) => m.Stoat) },
  { chapter: 4, title: 'Painting', load: () => import('./04-paint/Stoat').then((m) => m.Stoat) },
  { chapter: 5, title: 'The scene tree', load: () => import('./05-tree/Stoat').then((m) => m.Stoat) },
  { chapter: 6, title: 'Ops', load: () => import('./06-ops/Stoat').then((m) => m.Stoat) },
  { chapter: 7, title: 'History and undo', load: () => import('./07-history/Stoat').then((m) => m.Stoat) },
  { chapter: 8, title: 'Selection and groups', load: () => import('./08-selection/Stoat').then((m) => m.Stoat) },
  { chapter: 9, title: 'Actions', load: () => import('./09-actions/Stoat').then((m) => m.Stoat) },
  { chapter: 10, title: 'Deps and the adapter', load: () => import('./10-deps/Stoat').then((m) => m.Stoat) },
  { chapter: 11, title: 'Saving and loading', load: () => import('./11-save/Stoat').then((m) => m.Stoat) },
  { chapter: 12, title: 'Gestures', load: () => import('./12-gestures/Stoat').then((m) => m.Stoat) },
  {
    chapter: 13, title: 'Bindings and the dispatcher',
    load: () => import('./13-bindings/Stoat').then((m) => m.Stoat),
  },
  { chapter: 14, title: 'Drags and previews', load: () => import('./14-drags/Stoat').then((m) => m.Stoat) },
  { chapter: 15, title: 'Keys, scopes, and keymaps', load: () => import('./15-keys/Stoat').then((m) => m.Stoat) },
  { chapter: 16, title: 'Tools', load: () => import('./16-tools/Stoat').then((m) => m.Stoat) },
  { chapter: 17, title: 'Presets and contributions', load: () => import('./17-presets/Stoat').then((m) => m.Stoat) },
  {
    chapter: 18, title: 'Picking, affordances, and cursors',
    load: () => import('./18-picking/Stoat').then((m) => m.Stoat),
  },
  {
    chapter: 19, title: 'Snapping, guides, and measuring',
    load: () => import('./19-snapping/Stoat').then((m) => m.Stoat),
  },
  { chapter: 20, title: 'Schemas and stores', load: () => import('./20-schemas/Stoat').then((m) => m.Stoat) },
  { chapter: 21, title: 'One schema, every surface', load: () => import('./21-surfaces/Stoat').then((m) => m.Stoat) },
  { chapter: 22, title: 'The editing presets', load: () => import('./22-editing/Stoat').then((m) => m.Stoat) },
  {
    chapter: 23, title: 'Containers, layout, and pages',
    load: () => import('./23-containers/Stoat').then((m) => m.Stoat),
  },
  { chapter: 24, title: 'Paths', load: () => import('./24-paths/Paths').then((m) => m.Paths), side: true },
  {
    chapter: 25, title: 'Nodes that follow other nodes',
    load: () => import('./25-followers/Stoat').then((m) => m.Stoat),
  },
  { chapter: 26, title: 'Text', load: () => import('./26-text/Stoat').then((m) => m.Stoat) },
  {
    chapter: 27, title: 'Clipboard, drop, and paste',
    load: () => import('./27-clipboard/Stoat').then((m) => m.Stoat),
  },
  { chapter: 28, title: 'Menus and commands', load: () => import('./28-menus/Stoat').then((m) => m.Stoat) },
  {
    chapter: 29, title: 'Modes and capabilities', side: true,
    load: () => import('./29-modes/Modes').then((m) => m.Modes),
  },
  { chapter: 30, title: 'The UI kit', load: () => import('./30-kit/Stoat').then((m) => m.Stoat) },
  { chapter: 31, title: 'Themes, icons, and cursors', load: () => import('./31-themes/Stoat').then((m) => m.Stoat) },
  { chapter: 32, title: 'The editor frame', load: () => import('./32-editor/Stoat').then((m) => m.Stoat) },
  {
    chapter: 33, title: 'Instruments and trials', side: true,
    load: () => import('./33-routing-lab/RoutingLab').then((m) => m.RoutingLab),
  },
  {
    chapter: 34, title: 'Lab pages, annotations, and presenting', side: true,
    load: () => import('./34-lab-pages/RoutingLab').then((m) => m.RoutingLab),
  },
  { chapter: 35, title: 'Forge: a workshop for components', load: () => import('./35-forge/Stoat').then((m) => m.Stoat) },
  { chapter: 36, title: 'Large scenes', load: () => import('./36-large/Stoat').then((m) => m.Stoat) },
  { chapter: 37, title: 'More than one view', side: true, load: () => import('./37-views/Views').then((m) => m.Views) },
  { chapter: 38, title: 'Documents and editing sessions', side: true, load: () => import('./38-sessions/Sessions').then((m) => m.Sessions) },
  { chapter: 39, title: 'The renderer', side: true, load: () => import('./39-renderer/Shading').then((m) => m.Shading) },
  { chapter: 40, title: 'Export, print, and rendering off screen', load: () => import('./40-export/Stoat').then((m) => m.Stoat) },
  { chapter: 41, title: 'Time and the animator', side: true, load: () => import('./41-motion/Motion').then((m) => m.Motion) },
  { chapter: 42, title: 'Animating a scene', side: true, load: () => import('./42-scene-motion/SceneMotion').then((m) => m.SceneMotion) },
  { chapter: 43, title: 'Clips, rigs, and skins', side: true, load: () => import('./43-rig/Walk').then((m) => m.Walk) },
  { chapter: 44, title: 'Sound', side: true, load: () => import('./44-sound/Sound').then((m) => m.Sound) },
  { chapter: 45, title: '3D', side: true, load: () => import('./45-3d/Room').then((m) => m.Room) },
  { chapter: 46, title: 'Scales, charts, and simulations', load: () => import('./46-chart/Stoat').then((m) => m.Stoat) },
  { chapter: 47, title: 'Diagrams', load: () => import('./47-diagram/Stoat').then((m) => m.Stoat) },
  { chapter: 48, title: 'Extension units', side: true, load: () => import('./48-feature/Feature').then((m) => m.Feature) },
  { chapter: 49, title: 'Registries', side: true, load: () => import('./49-registry/Registry').then((m) => m.Registry) },
  { chapter: 50, title: 'Devtools, debugging, and tests', side: true, load: () => import('./50-replay/Replay').then((m) => m.Replay) },
  { chapter: 51, title: 'Composer and player', side: true, load: () => import('./51-viewer/Viewer').then((m) => m.Viewer) },
];
