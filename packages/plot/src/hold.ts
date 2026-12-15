/**
 * What a chart's drag preview holds from the press: the extent of the axis the chart fits to its data. Compiled with
 * it, a proposal lays out on the axis the pointer is read through, so the dragged mark follows the pointer; the
 * commit compiles without it, and the axis fits the new data.
 */
export interface PlotHold {
  /** The extent of the kind's fitted axis: an xychart's value axis, a gantt's time axis, a radar's radius. */
  domain?: readonly [number, number];
}
