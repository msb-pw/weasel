import { registerFont, registerFontOutlines } from '@weasel-js/core/renderer';
import { renderFigure } from './renderFigure';

/** The page scripts/guide-figures.mjs drives: it waits for `ready`, then calls `renderFigure` once per figure. */
declare global {
  interface Window {
    renderFigure: typeof renderFigure;
    figureFontsReady: Promise<unknown>;
  }
}

const url = (file: string) => `${import.meta.env.BASE_URL}inter/${file}`;
const variant = { weight: 400, style: 'normal' } as const;
// Eager rather than lazy, as the app shell registers it: a figure is measured once, so it must not measure before the face lands.
registerFontOutlines('sans-serif', variant, url('inter.ttf'));
window.figureFontsReady = registerFont('sans-serif', variant, url('inter.json'), url('inter.png'));
window.renderFigure = renderFigure;
