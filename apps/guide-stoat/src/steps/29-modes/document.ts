import { ellipsePath, pathNode, type Fill, type Path, type Stroke } from '@weasel-js/core';

/** What a node holds beside its path: the paint the kit's path painter reads. A path with no `fill` has none. */
export interface PathPaint {
  fill?: Fill | null;
  stroke?: Stroke | null;
}

/** A node's data: its geometry, in the node's own box, and its paint. */
export type PathData = PathPaint & { path: Path };

/** A connector's stroke: the one the example opens with, and each one connect mode draws. */
export const LINK_STROKE: Stroke = { paint: { color: '#555555' }, width: 4 };

/** The first connector's curve as SVG path data: one cubic segment, from the box's right edge to the ellipse's left. */
export const LINK_D = 'M160 100 C270 100 270 225 380 225';

/** The scene the example opens with: Chapter 24's two shapes and the connector between them. */
export const INITIAL = [
  pathNode<PathPaint, 'default'>('start', 'M40 60 H160 V140 H40 Z', {
    fill: { paint: { color: '#9ecae1' } }, stroke: { paint: { color: '#3182bd' }, width: 2 },
  }),
  pathNode<PathPaint, 'default'>('end', ellipsePath({ x: 380, y: 180, width: 140, height: 90 }), {
    fill: { paint: { color: '#a1d99b' } }, stroke: { paint: { color: '#31a354' }, width: 2 },
  }),
  pathNode<PathPaint, 'default'>('link', LINK_D, { stroke: LINK_STROKE }),
];
