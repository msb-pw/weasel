import { useEffect } from 'react';
import { compositeKey } from '@weasel-js/registry';
import { useActionsRegistry } from '../interactions/actions/ActionsProvider';
import type { ActionsRegistry } from '../interactions/actions/registry';
import {
  buildToolOffhandBindings,
  createToolOffhandAction,
  offhandKeyFor,
  type ToolOffhandBindingSpec,
} from '../interactions/actions/toolOffhand';
import type { Contribution, HotkeyTrigger } from './types';

/** The holds every live caller over one registry declares, and the one action registered for them. */
interface OffhandCallers {
  /** Newest last. */
  readonly specs: (readonly ToolOffhandBindingSpec[])[];
  release: () => void;
}

const callersOf = new WeakMap<ActionsRegistry, OffhandCallers>();

/** Every caller's holds, the newest caller's first, so its hold wins a key two callers bind. A hold two callers
 *  declare alike is listed once. */
function mergedSpecs(callers: OffhandCallers): ToolOffhandBindingSpec[] {
  const out = new Map<string, ToolOffhandBindingSpec>();
  for (const specs of [...callers.specs].reverse()) {
    for (const s of specs) {
      const key = compositeKey([s.toolId, ...[s.key].flat()]);
      if (!out.has(key)) out.set(key, s);
    }
  }
  return [...out.values()];
}

/** Adds one caller's holds to `registry`'s `tool.offhand`; returns the removal. */
function addHolds(registry: ActionsRegistry, specs: readonly ToolOffhandBindingSpec[]): () => void {
  const callers = callersOf.get(registry) ?? { specs: [], release: () => {} };
  callersOf.set(registry, callers);
  const sync = (): void => {
    const before = callers.release;
    // The new action goes in ahead of the old one leaving, so the id is never absent between them.
    callers.release = callers.specs.length === 0
      ? () => {}
      : registry.register(createToolOffhandAction(buildToolOffhandBindings(mergedSpecs(callers))));
    before();
  };
  callers.specs.push(specs);
  sync();
  return () => {
    const i = callers.specs.indexOf(specs);
    if (i === -1) return;
    callers.specs.splice(i, 1);
    sync();
  };
}

/**
 * Binds the consolidated `tool.offhand` action for every entry declaring an
 * `offhand` trigger, in the nearest `<ActionsProvider>`; its invoker reads
 * `params.toolId` off the matched binding. The registry answers one action per
 * id, so the callers sharing a registry share one action carrying the holds of
 * all of them. `useContributions` calls it, and so does any host that
 * assembles its entries above its own provider — `<SceneCanvas>` does — since
 * a null registry here registers nothing.
 */
export function useOffhandAction(entries: readonly Contribution<unknown>[]): void {
  const actionsRegistry = useActionsRegistry();
  const offhandSig = JSON.stringify(entries
    .filter((e) => e.eligibility?.offhand)
    .map((e) => [e.id, e.eligibility.offhand]));
  useEffect(() => {
    const pairs = JSON.parse(offhandSig) as [string, HotkeyTrigger][];
    if (!actionsRegistry || pairs.length === 0) return;
    return addHolds(actionsRegistry, pairs.map(([toolId, trigger]) => ({ toolId, key: offhandKeyFor(trigger) })));
  }, [actionsRegistry, offhandSig]);
}
