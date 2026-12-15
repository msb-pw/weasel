import type { LayoutArrival, LayoutChild, LayoutContainer, LayoutSnap, LayoutStrategy } from '@weasel-js/core';

/** `s`'s resting arrangement, with the bounds it needs when it sizes itself. */
function rest<TPose>(
  s: LayoutStrategy<TPose>, container: LayoutContainer, children: ReadonlyArray<LayoutChild<TPose>>,
): LayoutArrival<TPose> {
  return s.fit?.(container, children) ?? { poses: s.childPoses(container, children) };
}

/** Options for `createPerContainerStrategy`. */
export interface PerContainerOptions<TPose> {
  /** The snap every container shares: a strategy's `snap` is read with no
   *  container in hand, so it cannot come from the one the factory builds. */
  snap: LayoutSnap<TPose>;
  /** Shared for the same reason. Absent, a container's body is its bounds. */
  contains?: LayoutStrategy<TPose>['contains'];
  /** How many containers' strategies to keep. Past it, the one used longest
   *  ago is dropped and built again when next asked for. Default 256;
   *  `Infinity` keeps every one. `NaN` or a negative throws a `RangeError`. */
  max?: number;
}

/** A strategy `createPerContainerStrategy` built, and the way to drop one container's state. */
export type PerContainerStrategy<TPose> = LayoutStrategy<TPose> & {
  /** Drop what was built for `containerId`: for a container that is gone, or
   *  whose cached state no longer describes it. With `sceneKey`, only that
   *  scene's container of that id (`LayoutContainer.sceneKey`); without, the
   *  container of that id in every scene. */
  forget(containerId: string, sceneKey?: object): void;
};

/**
 * A layout strategy that keeps state, as one strategy value: `factory` runs
 * once for each container the layout is asked about, and what it returns
 * serves that container from then on, closing over whatever it caches — a
 * spatial index, the last arrangement, a solver's warm start.
 *
 * Declare the result on as many containers as you like, in as many scenes: a
 * container is told apart by its scene's `sceneKey` and its id, so two scenes'
 * containers of one id each get their own. A method the built
 * strategy leaves out behaves as its absence would.
 */
export function createPerContainerStrategy<TPose>(
  factory: (container: LayoutContainer) => LayoutStrategy<TPose>,
  opts: PerContainerOptions<TPose>,
): PerContainerStrategy<TPose> {
  const max = opts.max ?? 256;
  if (!(max >= 0)) throw new RangeError(`createPerContainerStrategy: max must be zero or more, got ${max}`);
  const built = new Map<string, { id: string; strategy: LayoutStrategy<TPose> }>();
  // Each scene a number, so one map keyed by scene and id keeps a single least-recently-used order across scenes.
  const scenes = new WeakMap<object, number>();
  let scenesSeen = 0;
  const keyOf = (id: string, sceneKey: object | undefined): string => {
    if (sceneKey === undefined) return `-:${id}`;
    let n = scenes.get(sceneKey);
    if (n === undefined) scenes.set(sceneKey, n = ++scenesSeen);
    return `${n}:${id}`;
  };

  const of = (container: LayoutContainer): LayoutStrategy<TPose> => {
    const key = keyOf(container.id, container.sceneKey);
    let entry = built.get(key);
    if (entry) built.delete(key);
    else entry = { id: container.id, strategy: factory(container) };
    // Re-inserted on every use, so the map's first key is the one used longest ago.
    built.set(key, entry);
    if (built.size > max) built.delete(built.keys().next().value!);
    return entry.strategy;
  };
  const forget = (containerId: string, sceneKey?: object): void => {
    if (sceneKey !== undefined) return void built.delete(keyOf(containerId, sceneKey));
    for (const [key, entry] of built) if (entry.id === containerId) built.delete(key);
  };

  return {
    snap: opts.snap,
    contains: opts.contains,
    forget,

    childPoses: (container, children) => of(container).childPoses(container, children),
    getDropTargets: (container, children, drop) => of(container).getDropTargets(container, children, drop),
    reflowPoses: (container, children, drop, target) => of(container).reflowPoses(container, children, drop, target),
    commitDrop: (container, children, drop, target) => of(container).commitDrop(container, children, drop, target),

    dropRegion: (container) => of(container).dropRegion?.(container) ?? null,
    acceptsDrop: (container, drop) => of(container).acceptsDrop?.(container, drop) ?? true,
    fit: (container, children) => rest(of(container), container, children),
    // Declined when the built strategy has none, so the layout pass arranges the container as that strategy's own would.
    arrive: (container, children, arrivals) => of(container).arrive?.(container, children, arrivals),
    depart: (container, children, departed) => of(container).depart?.(container, children, departed),
    contentExtent: (container, children) =>
      of(container).contentExtent?.(container, children) ?? container.bounds,
    releaseDrop: (container, children, dragged) =>
      of(container).releaseDrop?.(container, children, dragged) ?? null,
  };
}
