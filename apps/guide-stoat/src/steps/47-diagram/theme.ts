import { defineTheme } from '@weasel-js/theme';

/** Stoat's theme: the kit's built-in one with a few tokens pinned, so every other token, in every mode and density,
 *  comes from the theme it extends. The name becomes `data-wzl-theme` on the element the theme is applied to. */
export const stoatTheme = defineTheme({
  name: 'stoat',
  pins: {
    // The kit's own token, pinned in one mode: light's workspace is darkened so the white page stands off it, and
    // dark keeps the built-in value, since a `by` supplies only the values it names.
    'workspace-surface': { by: 'mode', light: '#d4d4d8' },
    // A token of Stoat's own, a reference, so it follows the token it names through both modes. It colors the chrome
    // Stoat draws itself: the outline of a canvas a file hovers.
    'stoat-chrome': '{accent}',
  },
});
