import type { Fill } from '@weasel-js/core';
import type { TextStyle } from '@weasel-js/text';
import type { TextNodeData } from '@weasel-js/text-tools';
import { STOAT_FONT } from './fonts';

/** A box's label: a text node of the kit's, so its data is the kit's, with Stoat's role beside it. `text` is the
 *  content, and what makes the node text. `runs` arrives when an edit styles a range: the same text, in styled
 *  pieces. */
export interface LabelData extends TextNodeData {
  role: 'label';
}

/** Every label's typography: centered lines, wrapped at the label's box. A run inherits whatever it does not set. */
const LABEL_STYLE: TextStyle = { fontFamily: STOAT_FONT, fontSize: 16, align: 'center', wrap: true };
/** The glyphs' paint. It is no part of the style: a text node keeps it in `fill`, the slot every node paints from. */
const LABEL_FILL: Fill = { paint: { color: '#1f2933' } };
/** How far the lines stay in from the label's box on every side, in world units. */
const LABEL_PADDING = 6;

/** A new label's data: plain text in the label style, its lines centered in the height of its box. */
export function labelData(text: string): LabelData {
  return { role: 'label', text, style: LABEL_STYLE, fill: LABEL_FILL, verticalAlign: 'center', padding: LABEL_PADDING };
}
