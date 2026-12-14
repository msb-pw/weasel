import type { ModeMachine } from '@weasel-js/modes';
import { CONNECT } from './modeDefs';
import { shapesOf, type PortsScene } from './ports';

// --8<-- [start:create-scope]
/** Makes the reader a scoping lookup asks for the nodes in scope: every shape with ports in connect mode, and
 *  otherwise the node the mode is on, which in path edit is the open path. The canvas asks once per node per
 *  paint, so the reader keeps its answer until the mode, its target, or the scene changes. */
export function createScope<TLayer extends string>(
  machine: ModeMachine, scene: PortsScene<TLayer>,
): () => ReadonlySet<string> {
  let held: { mode: string; target: string | null; version: number; ids: ReadonlySet<string> } | null = null;
  return () => {
    const mode = machine.registry.current().id;
    const target = machine.getActiveTargetId();
    const version = scene.getVersion();
    if (held?.mode === mode && held.target === target && held.version === version) return held.ids;
    const inScope = mode === CONNECT.id ? shapesOf(scene).map((node) => node.id) : target ? [target] : [];
    const ids = new Set<string>(inScope);
    held = { mode, target, version, ids };
    return ids;
  };
}
// --8<-- [end:create-scope]
