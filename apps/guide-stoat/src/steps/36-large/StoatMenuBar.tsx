import { usePrefsState } from '@weasel-js/prefs/react';
import { MenuBar } from '@weasel-js/ui/components/MenuBar';
import { MENU_BAR } from './menus';
import { STOAT_PREFS, useShellPrefs } from './prefs';

/** Stoat's menu bar, which the frame places above the app as its `topbar`. An action row needs nothing passed: it
 *  finds its action in the registry around the bar. A value row needs somewhere to read and write, and the bar's are
 *  the preferences store, with `over` naming the schema the View menu's aliases point into. The bar the frame draws
 *  from its `menus` prop is handed no values, so Stoat builds the frame's schema and draws the kit's bar itself. */
export function StoatMenuBar() {
  const { values, set } = usePrefsState(useShellPrefs());
  return <MenuBar className="stoat-menubar" schema={MENU_BAR} over={STOAT_PREFS} values={values} onChange={set} />;
}
