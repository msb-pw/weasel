/**
 * One SVG for both of the guide's color schemes. A figure is drawn twice, in Stoat's `FIGURE_THEMES`
 * (apps/guide-stoat/src/figure/renderFigure.ts), and the two drawings differ only in their colors; each color pair
 * becomes a CSS variable that Material's dark scheme (`[data-md-color-scheme="slate"]`) switches. The guide inlines the result, so the figure follows the page.
 */

const COLOR = /\b(fill|stroke)="(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))"/g;
const DARK_SCHEME = '[data-md-color-scheme="slate"]';

/** The full-page rectangle the export paints first: cleared so the figure sits on the page's own background. */
function clearBackground(svg) {
  const [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/) ?? [];
  if (w === undefined) return svg;
  return svg.replace(new RegExp(`(<path d="M0 0h${w}v${h}h-${w}Z" )fill="#[0-9a-fA-F]+"`), '$1fill="none"');
}

/**
 * Merge `light` and `dark`, the same figure drawn in each scheme's theme, into one SVG for an inline figure named
 * `key`: classed `wf-<key>`, its ids prefixed with it, and its embedded face renamed so it cannot replace the page's
 * own `sans-serif`.
 */
export function mergeSchemes(light, dark, key) {
  light = clearBackground(light);
  dark = clearBackground(dark);
  const blank = (s) => s.replace(COLOR, '$1=""');
  if (blank(light) !== blank(dark)) throw new Error('the light and dark drawings differ in more than their colors');

  const darkColors = [...dark.matchAll(COLOR)].map((m) => m[2]);
  const vars = new Map();
  let i = 0;
  // A var() in a presentation attribute is not honored everywhere, so each tag's colors move into one style attribute.
  let svg = light.replace(/<[^>]+>/g, (tag) => {
    const style = [];
    const rest = tag.replace(COLOR, (_, attr, l) => {
      const pair = `${l}|${darkColors[i++]}`;
      if (!vars.has(pair)) vars.set(pair, `--wf${vars.size}`);
      style.push(`${attr}:var(${vars.get(pair)})`);
      return '';
    });
    return style.length === 0 ? tag : rest.replace(/\s*(\/?>)$/, ` style="${style.join(';')}"$1`);
  });

  const scope = `svg.wf-${key}`;
  const decls = (side) => [...vars].map(([pair, name]) => `${name}:${pair.split('|')[side]}`).join(';');
  const css = `${scope}{${decls(0)}}${DARK_SCHEME} ${scope}{${decls(1)}}`;
  const ids = new Set([...svg.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const id of ids) {
    svg = svg.replaceAll(` id="${id}"`, ` id="wf-${key}-${id}"`).replaceAll(`url(#${id})`, `url(#wf-${key}-${id})`);
  }
  return svg
    .replace('<svg ', `<svg class="wf-${key}" role="img" `)
    .replace('<style>', `<style>${css}`)
    .replaceAll('font-family:"sans-serif"', 'font-family:"wf-sans"')
    .replaceAll('font-family="&quot;sans-serif&quot;', 'font-family="&quot;wf-sans&quot;');
}
