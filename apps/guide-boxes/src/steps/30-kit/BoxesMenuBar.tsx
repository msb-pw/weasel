import { usePrefsState } from '@weasel-js/prefs/react';
import { MenuBar } from '@weasel-js/ui/components/MenuBar';
import { MENU_BAR } from './menus';
import { BOXES_PREFS, type BoxesPrefs } from './prefs';

/** Boxes' menu bar. An action row needs nothing passed: it finds its action in the registry around the bar. A value
 *  row needs somewhere to read and write, and the bar's are the preferences store, with `over` naming the schema the
 *  View menu's aliases point into. */
export function BoxesMenuBar({ prefs }: { prefs: BoxesPrefs }) {
  const { values, set } = usePrefsState(prefs);
  return <MenuBar className="boxes-menubar" schema={MENU_BAR} over={BOXES_PREFS} values={values} onChange={set} />;
}
