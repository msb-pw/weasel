/** What PDF's own stroke operator draws of a stroke. `coverage.test.ts` holds the writer to it. */
import type { CommandStroke } from '@weasel-js/paint';
import type { Coverage } from '@weasel-js/registry';

/** Said of a stroke drawn as its outline, which is filled with one paint. */
export const VERTEX_COLORS = 'stroke vertexColors approximated by a single paint';
const OF_ONE_WIDTH = 'a line has one width';

/** A stroke as the `S` operator draws it. One that sets anything `lost` here is drawn by filling its outline, which keeps
 *  all of it but its vertex colors, so only those are reported. */
export const NATIVE_STROKE: Coverage<CommandStroke> = {
  paint: 'kept', width: 'kept', cap: 'kept', join: 'kept', miterLimit: 'kept', dash: 'kept', dashOffset: 'kept', trim: 'kept',
  // Each drawn as commands of its own.
  markerStart: 'kept', markerMid: 'kept', markerEnd: 'kept',
  align: { lost: 'a line lies centered on its path', unless: (v) => v === 'center' },
  vertexColors: { lost: VERTEX_COLORS, unless: (v) => v.length === 0 },
  vertexWidths: { lost: OF_ONE_WIDTH, unless: (v) => v.length === 0 },
  nib: { lost: OF_ONE_WIDTH, unless: (v) => !(v.ratio < 1) },
  varyingWidthJoinThreshold: { inert: 'says how widths that vary join, and such a stroke is drawn as its outline' },
};
