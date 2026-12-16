import type { PlotMark } from './types';

/** Appends each list's marks to `marks`, one at a time: a spread into `push` throws past the engine's argument
 *  limit, which a chart's data can reach. */
export function appendMarks(marks: PlotMark[], ...lists: readonly (readonly PlotMark[])[]): void {
  for (const list of lists) for (const m of list) marks.push(m);
}
