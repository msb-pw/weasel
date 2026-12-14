import { bakeCursor, cursorGlyph, markedGlyph, type CursorGlyph, type CursorMark } from '@weasel-js/cursor';

/** Stoat's own mark, for a connector being drawn: two boxes and the line between them. A mark is drawn in a box of its
 *  own, 10 units a side here, which a glyph's slot scales and places. The squares are filled, since an outline this
 *  small is a ring of single pixels, and they sit a tenth of a unit off center so that in the crosshair's slot their
 *  edges land on whole pixels at the 24 pixels a cursor is baked at. */
const LINK_MARK: CursorMark = {
  box: 10,
  paths: [
    // The line first, so the squares' ink covers its ends.
    { role: 'stroke', d: 'M 1.9 7.9 L 7.9 1.9', width: 1.6 },
    { role: 'ink', d: 'M 0.4 6.4 L 3.4 6.4 L 3.4 9.4 L 0.4 9.4 Z' },
    { role: 'ink', d: 'M 6.4 0.4 L 9.4 0.4 L 9.4 3.4 L 6.4 3.4 Z' },
  ],
};

/** The cursor over a port, where a drag draws a connector: the kit's crosshair, which is aimed with, carrying Stoat's
 *  mark in the slot the crosshair leaves for one. The crosshair moves up and left to make room, and its hotspot moves
 *  with it. */
export const LINK_GLYPH: CursorGlyph = markedGlyph(cursorGlyph('crosshair'), LINK_MARK);

/** The glyph as a CSS cursor: an SVG image with its hotspot, then the keyword shown where the image is refused. */
export const LINK_CURSOR = bakeCursor(LINK_GLYPH, { fallback: 'crosshair' });
