import {
  HANDLE_BASE_PX, composeAffordanceLayer,
  type Affordance, type AffordanceRegion, type ChromeState, type CursorSpec, type NodeId, type PresetBuildContext,
  type Scene,
} from '@weasel-js/core';

/** The connection handles' id: their layer's, their affordance's, and so their chrome id. A press on one reports
 *  the hit kind `layer:stoat.connect-handle` and the owner `stoat.connect-handle`. */
export const CONNECT_HANDLE = 'stoat.connect-handle';

/** What a press on a handle hands the action that picks up the drag: the box the handle belongs to. */
export interface ConnectScratch {
  from: NodeId;
}

/** An authored cursor: the crosshair glyph with the "add" mark in its corner, baked to a CSS image. */
export const CONNECT_CURSOR: CursorSpec = { glyph: 'crosshair', mark: 'add', fallback: 'crosshair' };

/** How far the handle sits off a box's right edge, in screen pixels, so it clears the edge's resize handle. */
const STANDOFF_PX = 20;
/** The handle's painted square, in screen pixels. */
const SIZE_PX = 10;

// --8<-- [start:handle-colors]
/** What a handle is painted in. A canvas paint is a plain color, so these are values, never `var(--wzl-…)`. */
export interface HandleColors {
  fill: string;
  edge: string;
}

/** The handles' colors on a canvas no theme has reached: the ones they had before Stoat had a theme. */
const UNTHEMED: HandleColors = { fill: '#08519c', edge: '#ffffff' };

/** Each canvas's colors, kept by the context its presets are built with. Held weakly, so one goes with its canvas. */
const themed = new WeakMap<PresetBuildContext, HandleColors>();

/** The colors a canvas paints its handles in now. */
export const handleColorsOf = (canvas: PresetBuildContext): HandleColors => themed.get(canvas) ?? UNTHEMED;

/** Gives a canvas its handles' colors, and asks it for a frame, since nothing else tells it that they changed. */
export function setHandleColors(canvas: PresetBuildContext, colors: HandleColors): void {
  themed.set(canvas, colors);
  canvas.requestRedraw();
}
// --8<-- [end:handle-colors]

/** One handle on each selected box, off the middle of its right edge. `colorsOf` is asked at every draw. */
function connectAffordance(sceneOf: () => Scene<unknown, string, unknown>, colorsOf: () => HandleColors): Affordance {
  const isBox = (id: NodeId) => (sceneOf().get(id)?.data as { role?: string } | undefined)?.role === 'box';
  return {
    id: CONNECT_HANDLE,
    regions: (state: ChromeState) => state.selection.filter(isBox).flatMap((id): AffordanceRegion<ConnectScratch>[] => {
      const b = state.boundsOf(id);
      if (!b) return [];
      const { fill, edge } = colorsOf();
      return [{
        id: `${id}:connect`,
        // The point is in the box's own frame, so the handle turns with a turned box.
        targetId: id,
        shape: {
          kind: 'point', x: b.x + b.width, y: b.y + b.height / 2, hitRadiusPx: HANDLE_BASE_PX, turned: true,
          standoff: { px: STANDOFF_PX, normal: { x: 1, y: 0 } },
        },
        paint: { kind: 'square', sizePx: SIZE_PX, fill: { paint: { color: fill } }, stroke: { paint: { color: edge }, width: 1 } },
        cursor: CONNECT_CURSOR,
        // A press here belongs to the handle's own bindings, whatever tool is active. A double-click is not claimed.
        strength: 'exclusive',
        claimedKinds: ['pointer'],
        bind: () => ({ initialScratch: { from: id } }),
      }];
    }),
  };
}

/** The handles as a hit-tested layer: drawn and grabbed from the one declaration. */
export function createConnectLayer(sceneOf: () => Scene<unknown, string, unknown>, colorsOf: () => HandleColors) {
  return composeAffordanceLayer(CONNECT_HANDLE, 'Connection handles', [connectAffordance(sceneOf, colorsOf)]);
}
