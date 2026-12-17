/**
 * Dragging a plot's handle to edit the value behind it. The handle layer
 * claims the press; this action previews every mark the proposed spec
 * redraws, and commits the spec as one edit of the plot's root.
 */
import type { Action, InvocationCtx, NodeId, OngoingHandle, ProposedNode, RectPose, Scene, AnyScene } from '@weasel-js/core';
import type { PlotPoint } from '../marks/types';
import { textMeasure, type PlotMeasure } from '../measure';
import { compilePlot, type PlotData } from '../plotData';
import { markSpecs, plotMarkOf, plotRootOf, plotSizeOf, replacePlotData, type PlotSceneData, type PlotSpec } from '../plotScene';
import { plotEditorOf } from './editors';
import { createPlotFrame, plotHandleScratchOf, type PlotFrame } from './handleLayer';
import { redrawnMarks } from './redrawn';

/** The action that drags a plot's handle. */
export const EDIT_PLOT_VALUE_ACTION_ID = 'plot.editValue';

/** A plot edited: the root, and the spec it now holds. */
export interface PlotEdit {
  rootId: string;
  data: PlotData;
}

/** Options for {@link createPlotDragAction}. `toPlot` reads the pointer into the plot; `fromPlot` places the handles,
 *  where `createPlotEditingContribution` hands these on to the handle layer. */
export interface PlotDragOptions extends PlotFrame {
  id?: string;
  /** Default {@link textMeasure}. */
  measure?: PlotMeasure;
  /** Defaults to {@link replacePlotData} against `deps.scene`, labeled "Edit value". */
  commit?: (edit: PlotEdit, ctx: InvocationCtx) => void;
}

/** What a drag captured at its press, read-only after. */
interface PlotPress {
  rootId: string;
  /** The spec the root held at the press. */
  data: PlotData;
  /** The spec the pointer at a point in the plot's coordinates proposes. */
  propose: (at: PlotPoint) => PlotData;
  /** From the world to the plot's coordinates, the grab offset included. */
  toPlot: (world: PlotPoint) => PlotPoint;
  redraw: (data: PlotData) => PlotSpec<string>[];
  deps: InvocationCtx['deps'];
}

function pressOf(ctx: InvocationCtx, measure: PlotMeasure, frame: PlotFrame): PlotPress | null {
  const pressed = plotHandleScratchOf(ctx.drag?.affordance);
  const scene = ctx.deps.scene as AnyScene | undefined;
  const root = pressed === null ? undefined : scene?.get(pressed.rootId as NodeId);
  const trait = plotRootOf(root);
  const mark = plotMarkOf(pressed === null ? undefined : scene?.get(pressed.markId as NodeId));
  const editor = trait && plotEditorOf(trait.data);
  if (pressed === null || scene === undefined || root === undefined || trait === null || mark === null || editor === null) return null;
  const size = plotSizeOf(root);
  const propose = editor.drag(trait.data, mark, size, trait.theme, measure, pressed.part);
  if (propose === null) return null;
  const hold = editor.hold?.(trait.data);
  const { toPlot } = createPlotFrame(scene, frame);
  const at = (w: PlotPoint) => toPlot(w, pressed.rootId);
  // The grab offset is taken in the plot, so it holds however the frame maps the world onto it.
  const handle = at(pressed.at);
  const start = at(ctx.drag?.start ?? ctx.world);
  const grab = { x: handle.x - start.x, y: handle.y - start.y };
  return {
    rootId: pressed.rootId,
    data: trait.data,
    propose,
    toPlot: (w) => { const p = at(w); return { x: p.x + grab.x, y: p.y + grab.y }; },
    // Drawn on the axis the pointer is read through, held from the press; the commit fits it afresh.
    redraw: (data) => markSpecs(pressed.rootId, root.layer, compilePlot(data, size, trait.theme, measure, hold)),
    deps: ctx.deps,
  };
}

/** The default commit: the spec into the root, its marks rebuilt, as one history entry, "Edit value". */
export function commitPlotToScene(edit: PlotEdit, ctx: InvocationCtx, measure: PlotMeasure = textMeasure): void {
  const scene = ctx.deps.scene as AnyScene | undefined;
  if (scene === undefined || plotRootOf(scene.get(edit.rootId as NodeId)) === null) return;
  replacePlotData(scene as Scene<unknown, string, RectPose>, edit.rootId, edit.data, { label: 'Edit value', measure });
}

/** The `plot.editValue` action: an ongoing drag that moves one value of a plot, previewing the marks it redraws. */
export function createPlotDragAction(opts: PlotDragOptions = {}): Action {
  const measure = opts.measure ?? textMeasure;
  const commit = opts.commit ?? ((edit: PlotEdit, ctx: InvocationCtx) => commitPlotToScene(edit, ctx, measure));
  return {
    id: opts.id ?? EDIT_PLOT_VALUE_ACTION_ID,
    label: 'Edit value',
    group: 'plot',
    requires: ['scene'],
    eligible: { mode: 'normal' },
    invoker: {
      timing: 'ongoing',
      start(ctx: InvocationCtx): OngoingHandle {
        const p = pressOf(ctx, measure, opts);
        if (p === null) return {};
        // Null until the pointer moves, so a still click commits nothing.
        let next: PlotData | null = null;
        let shown = new Map<string, PlotSpec<string>>();
        // The marks the proposed spec no longer draws, each shown with its trait and nothing to paint.
        let dropped = new Map<string, PlotSceneData>();
        // The marks only the proposed spec draws.
        let added: ProposedNode[] = [];
        let open = true;
        const scene = ctx.deps.scene as AnyScene;
        // A spec put in the root since the press (new data from the host) outdates the drag, which then commits nothing.
        const current = () => plotRootOf(scene.get(p.rootId as NodeId))?.data === p.data;
        const previewing = () => (open && next !== null && current() ? shown : null);
        return {
          kind: 'plot-drag-value',
          onMove(moveCtx: InvocationCtx): void {
            next = p.propose(p.toPlot(moveCtx.world));
            ({ shown, dropped, added } = redrawnMarks(scene, p.rootId, p.redraw(next)));
          },
          previewIds: () => {
            const specs = previewing();
            return specs === null ? null : [...specs.keys(), ...dropped.keys()];
          },
          previewPose: (id) => previewing()?.get(id)?.pose ?? null,
          previewData: (id) => (previewing() === null ? null : shown.get(id)?.data ?? dropped.get(id) ?? null),
          previewAdds: () => (previewing() === null ? null : added),
          onEnd(endCtx: InvocationCtx, reason: 'commit' | 'cancel'): void {
            open = false;
            if (reason !== 'commit' || next === null || !current()) return;
            const data = p.propose(p.toPlot(endCtx.world));
            if (data !== p.data) commit({ rootId: p.rootId, data }, { ...endCtx, deps: p.deps });
          },
        };
      },
    },
    enabled: () => true as const,
  };
}
