// A release-filter badge is its drawing alone, grown about the center to fill the box a rounded-square
// frame once held (ruled 2026-12-12). Bodies are still drawn at the frame's scale, the widest inking
// 3.08–16.93; SCALE takes that to about 1.5–18.5. Stroke widths are divided by it, so lines keep the
// kit's weights rather than thickening with the drawing.
const SCALE = 1.25;
const DEFAULT_WIDTH = 1.5;

const thin = (w) => String(Math.round((Number(w) / SCALE) * 1e4) / 1e4);

const grown = (body) =>
  `<g transform="translate(10 10) scale(${SCALE}) translate(-10 -10)" stroke-width="${thin(DEFAULT_WIDTH)}">` +
  body.replace(/stroke-width="([\d.]+)"/g, (_, w) => `stroke-width="${thin(w)}"`) +
  '</g>';

export const badges = (set) => Object.fromEntries(Object.entries(set).map(([k, body]) => [k, grown(body)]));
