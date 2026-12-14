import { useLayoutEffect } from 'react';
import type { PresetComponentProps } from '@weasel-js/core';
import { useColorHex } from '@weasel-js/theme/react';
import { setHandleColors } from './handle';

/** The connection handles' colors, read from the theme each canvas sits under: a component of the connect preset, so
 *  each canvas renders one of its own. `useColorHex` answers a token's value under the nearest `ThemeProvider`, as a
 *  hex a canvas paint can hold. A change of mode renders this again with other values, which the canvas is handed
 *  along with a request for a frame: nothing is mounted again, and the handles' layer is the one it was. */
export function HandleTheme({ canvas }: PresetComponentProps) {
  const hex = useColorHex();
  const fill = hex({ ref: 'stoat-chrome' });
  const edge = hex({ ref: 'stoat-chrome-edge' });
  useLayoutEffect(() => {
    // Under a theme that lacks Stoat's tokens, the built-in one included, the handles keep their plain colors.
    if (fill !== undefined && edge !== undefined) setHandleColors(canvas, { fill, edge });
  }, [canvas, fill, edge]);
  return null;
}
