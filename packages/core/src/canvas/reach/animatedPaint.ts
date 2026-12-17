/** Which nodes animated paint changed, which the scene's own change feed does not say. */
import type { PaintOverrides } from '../paintOverrides';

/**
 * The ids of `nodes` painted over by an animator's colors or trims since the last call, or no longer
 * painted over: those whose picture may have moved. Empty, and nothing is asked, while neither registry's
 * version moves. An override given as a function of time counts only then.
 */
export function createAnimatedPaintChanges(): (
  overrides: PaintOverrides | undefined, nodes: () => Iterable<string>,
) => readonly string[] {
  let seen: readonly unknown[] = [undefined, undefined, undefined, undefined];
  let painted: string[] = [];
  return (overrides, nodes) => {
    const colors = overrides?.colorOverrides, trims = overrides?.trimOverrides;
    const now = [colors, colors?.version(), trims, trims?.version()];
    if (now.every((v, i) => v === seen[i])) return [];
    seen = now;
    const before = painted;
    painted = [];
    if (colors || trims) for (const id of nodes()) if (colors?.has(id) === true || trims?.has(id) === true) painted.push(id);
    return [...before, ...painted];
  };
}
