import { useMemo } from 'react';
import {
  HOME_VIEW, SceneCanvas, ViewMarker, fitViewToBounds, pagesBounds,
  type AimSource, type PlacedPage, type RenderLayer, type Scene, type SceneCanvasApi, type View, type ViewMarkerStyle,
} from '@weasel-js/core';
import { useColorHex } from '@weasel-js/theme/react';
import type { StoatLayer } from '../36-large/Stoat';
import type { StoatData } from '../36-large/drawBox';

/** The minimap's size in CSS pixels. */
export const MINIMAP = { width: 400, height: 110 };

/** The minimap's camera: every page, fitted with a margin of 8 CSS pixels. */
export function minimapViewFor(pages: readonly PlacedPage[]): View {
  const run = pagesBounds(pages);
  return (run && fitViewToBounds(run, MINIMAP, HOME_VIEW, { padding: 8 })) ?? HOME_VIEW;
}

// --8<-- [start:create-aim-source]
/** A view on another canvas, handed to a marker by value: what it shows, read from that canvas, the writer that moves
 *  it there, and a subscription that repaints the marker after each frame the view paints, which is how a pan, a zoom,
 *  or a move of the seam reaches the minimap. */
export function createAimSource(canvas: SceneCanvasApi): AimSource {
  return {
    aim: () => canvas.aimOf(null),
    setAim: (aim) => { canvas.setAim(null, aim); },
    subscribe: (listener) => canvas.subscribeFrame(listener),
  };
}
// --8<-- [end:create-aim-source]

/** An outline two pixels wide and solid, in a color of the theme's: white, the default, is lost on the paper. */
function outline(color: string | undefined): ViewMarkerStyle {
  return { stroke: color, width: 2, dash: [] };
}

interface MinimapProps {
  scene: Scene<StoatData, StoatLayer>;
  /** The document's pages, which the minimap frames, and the paper drawn under them. */
  pages: readonly PlacedPage[];
  paper: RenderLayer<unknown>;
  /** The two views' canvases, mounted. */
  left: SceneCanvasApi;
  right: SceneCanvasApi;
}

// --8<-- [start:minimap]
/** A third canvas on the scene, framed on every page and given no presets, so it only draws: a press does nothing
 *  here but grab an outline. Each view's outline is a view marker, in the color of that view's header. */
export function Minimap({ scene, pages, paper, left, right }: MinimapProps) {
  const view = useMemo(() => minimapViewFor(pages), [pages]);
  const leftAim = useMemo(() => createAimSource(left), [left]);
  const rightAim = useMemo(() => createAimSource(right), [right]);
  // A marker is painted on the canvas, so its color is a value, read from the theme the app is under.
  const hex = useColorHex();
  return (
    <div className="views-minimap" role="group" aria-label="Minimap">
      <SceneCanvas
        className="views-workspace"
        width={MINIMAP.width}
        height={MINIMAP.height}
        scene={scene}
        view={view}
        layers={{ page: { layer: paper, before: 'scene' } }}
      >
        {/* A drag on an outline writes its view's aim, which moves that view. */}
        <ViewMarker id="left" source={leftAim} target={null} style={outline(hex({ ref: 'accent' }))} />
        <ViewMarker id="right" source={rightAim} target={null} style={outline(hex({ ref: 'secondary' }))} />
      </SceneCanvas>
      <p className="views-hint">Drag an outline to move its view.</p>
    </div>
  );
}
// --8<-- [end:minimap]
