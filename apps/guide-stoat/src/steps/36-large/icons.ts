import type { IconTable } from '@weasel-js/icons';
import { kitIcons } from '@weasel-js/ui-canvas/kit-icons';
import { icons as stoatIcons } from '../../icons.table';

/** Every glyph a control here may name: the kit's tables, then Stoat's own. One list, which the app and any story of
 *  its components mount, and a constant, since the registry is rebuilt when it is handed a new list. */
export const ICONS: readonly IconTable[] = [...kitIcons, stoatIcons];
