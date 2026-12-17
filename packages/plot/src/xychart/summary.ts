/**
 * An xychart's series drawn as a summary, where its marks would stand closer than a view can tell apart: each bin along
 * the category axis shows the reach of its values and their mean. Here the bins become 2D paths; `bins.ts` knows no
 * dimension.
 */
import type { DrawCommand } from '@weasel-js/core';
import { maxOf, minOf, PathBuilder, type Path } from '@weasel-js/geom';
import type { PlotMeasure } from '../measure';
import { seriesColor, type PlotTheme } from '../theme';
import { binXySeries, type XyBins } from './bins';
import { xyBaseline, xyFrame, type XyLayout } from './compile';
import type { XyChartData } from './types';

/** How strongly the reach of a bin's values is painted beside their mean. */
const REACH_OPACITY = 0.35;
/** The stroke of a mean drawn as a line, in the plot's units: a line mark's own. */
const LINE_WIDTH = 2;

/** Somewhere along the category axis and somewhere along the value axis, as the point of the plot it is. */
type Place = (along: number, across: number) => readonly [number, number];

/** The outline of steps `width` wide from `low` to `high`, the ones that touch as one region. */
function stepsPath(starts: ArrayLike<number>, width: number, low: (i: number) => number, high: (i: number) => number, pitch: number, at: Place): Path {
  const b = new PathBuilder().autoOrigin();
  const touching = width >= pitch;
  let from = 0;
  while (from < starts.length) {
    let to = from + 1;
    while (touching && to < starts.length && starts[to]! - starts[to - 1]! <= pitch * 1.5) to++;
    for (let i = from; i < to; i++) {
      const [x0, y0] = at(starts[i]!, high(i));
      const [x1, y1] = at(starts[i]! + width, high(i));
      if (i === from) b.moveTo(x0, y0);
      else b.lineTo(x0, y0);
      b.lineTo(x1, y1);
    }
    for (let i = to - 1; i >= from; i--) {
      const [x1, y1] = at(starts[i]! + width, low(i));
      const [x0, y0] = at(starts[i]!, low(i));
      b.lineTo(x1, y1).lineTo(x0, y0);
    }
    b.close();
    from = to;
  }
  return b.build();
}

function meanPath(bins: XyBins, across: (v: number) => number, at: Place): Path {
  const b = new PathBuilder().autoOrigin();
  for (let i = 0; i < bins.start.length; i++) {
    const [x, y] = at(bins.start[i]! + bins.size / 2, across(bins.mean[i]!));
    if (i === 0) b.moveTo(x, y);
    else b.lineTo(x, y);
  }
  return b.build();
}

/** The bars' summary: solid from the baseline to each bin's mean, and fainter over everything its bars cover. */
function barSummary(bins: XyBins, slice: { from: number; width: number }, layout: XyLayout, across: (v: number) => number, color: string, at: Place): DrawCommand[] {
  const base = layout.value.position(xyBaseline(layout.value));
  const starts = bins.start.map((s) => s + slice.from);
  const [lo, hi] = [(i: number) => across(bins.min[i]!), (i: number) => across(bins.max[i]!)];
  const steps = (low: (i: number) => number, high: (i: number) => number) => stepsPath(starts, slice.width, low, high, bins.size, at);
  return [
    { kind: 'path', path: steps((i) => Math.min(base, lo(i), hi(i)), (i) => Math.max(base, lo(i), hi(i))), fill: solid(color, REACH_OPACITY) },
    { kind: 'path', path: steps(() => base, (i) => across(bins.mean[i]!)), fill: solid(color) },
  ];
}

/** A line's summary: a band over its values' reach in each bin, and a line through their means. */
function lineSummary(bins: XyBins, across: (v: number) => number, color: string, at: Place): DrawCommand[] {
  return [
    { kind: 'path', path: stepsPath(bins.start, bins.size, (i) => across(bins.min[i]!), (i) => across(bins.max[i]!), bins.size, at), fill: solid(color, REACH_OPACITY) },
    { kind: 'path', path: meanPath(bins, across, at), stroke: { paint: { kind: 'solid', color }, width: LINE_WIDTH, join: 'round', cap: 'round' } },
  ];
}

const solid = (color: string, opacity?: number) => ({ paint: { kind: 'solid' as const, color, ...(opacity === undefined ? {} : { opacity }) } });

/** `data` in a box of `size` as its series' summaries, binned `bin` apart, in the plot's own coordinates: where its marks
 *  would stand, between the axes they would stand between. */
export function xySummary(
  data: XyChartData, size: { width: number; height: number }, theme: PlotTheme, measure: PlotMeasure, bin: number,
): DrawCommand[] {
  const { layout } = xyFrame(data, size, theme, measure);
  const { value, slots } = layout;
  const at: Place = layout.orientation === 'vertical' ? (along, across) => [along, across] : (along, across) => [across, along];
  // Held to the axis, as the marks are.
  const [lo, hi] = [minOf(value.range), maxOf(value.range)];
  const [d0, d1] = [Math.min(...value.domain), Math.max(...value.domain)];
  const across = (v: number) => Math.min(hi, Math.max(lo, value.position(v)));
  const bars = data.series.filter((s) => s.kind === 'bar').length;
  let bar = 0;
  return data.series.flatMap((series, s) => {
    const color = seriesColor(theme, s);
    if (series.kind === 'bar') {
      const width = bin / bars;
      return barSummary(binXySeries(series.values, slots, bin), { from: width * bar++, width }, layout, across, color, at);
    }
    // A line's points past the axis are not drawn, so they are no part of what a bin shows.
    const bins = binXySeries(series.values.map((v) => (v >= d0 && v <= d1 ? v : NaN)), slots, bin);
    return bins.start.length === 0 ? [] : lineSummary(bins, across, color, at);
  });
}
