import { pref, type PrefBase } from '@weasel-js/prefs';
import type { FloatingPlacement } from '@weasel-js/ui/components/FloatingPanel';
import type { DockSpec, ToolbarLayout } from '@weasel-js/ui/components/ToolbarDock';

/** Where a toolbar may sit: along the top of the workspace, or along its foot. */
export const DOCKS: readonly DockSpec[] = [{ id: 'top', edge: 'top' }, { id: 'bottom', edge: 'bottom' }];

/** The toolbars, each id with the name its bar shows. */
export const TOOLBARS = { view: 'View', edit: 'Edit', history: 'History', file: 'File' } as const;
export type ToolbarId = keyof typeof TOOLBARS;

/** The sidebar's tabs, each id with the name its tab shows. */
export const TABS = { inspector: 'Inspector', boxes: 'Boxes', order: 'Paint order' } as const;
export type TabId = keyof typeof TABS;

// The schema has no kind for a toolbar layout or a panel's place, so each is a leaf of a kind of Stoat's own: its
// value is read and written whole, as stored, and `hidden` keeps it out of the preferences dialog.
const TOOLBAR_LAYOUT = {
  kind: 'data',
  name: 'Toolbar layout',
  description: 'Which dock and row each toolbar sits in, or where it floats.',
  hidden: true,
  // Each toolbar starts on a row of its own along the top.
  default: { docks: { top: [['view'], ['edit'], ['history'], ['file']] }, floating: {} } as ToolbarLayout,
} as const satisfies PrefBase<'data', ToolbarLayout>;

const HISTORY_PLACE = {
  kind: 'data',
  name: 'History panel',
  description: 'Where the history panel floats over the workspace.',
  hidden: true,
  default: { x: 0, y: 0, anchor: 'bottom-right' } as FloatingPlacement,
} as const satisfies PrefBase<'data', FloatingPlacement>;

/** How this person has arranged the app: preferences like the rest, and never part of a saved file. */
export const SHELL_PREFS = pref.group('Shell', {
  toolbars: TOOLBAR_LAYOUT,
  tab: pref.enum('Open tab', 'inspector', ['inspector', 'boxes', 'order'], { hidden: true }),
  history: HISTORY_PLACE,
});
