import { createContext, useCallback, useRef } from 'react';
import type { CurveLayer, LayerCtx } from './layerTypes';
import type { ControlEdits, Edit } from '@weasel-js/ui-input';

/** One layer a child of the editor registered: the layer, the state its consumer holds, and the edits of that state. */
export interface LayerEntry {
  layer: CurveLayer<unknown>;
  state: unknown;
  edits: ControlEdits<unknown>;
  /** The edit {@link openLayer} last opened, and what to run as it commits. */
  opened?: { edit: Edit<unknown>; onCommit?: () => void };
  /** The group the layer draws into, whose place in the plot is its place in the stack. */
  el: SVGGElement | null;
}

/** Opens an edit of a layer's state, or null while one is open. `onCommit` runs as it commits, ahead of the layer's
 *  `onChange`. */
export function openLayer(entry: LayerEntry, onCommit?: () => void): Edit<unknown> | null {
  const edit = entry.edits.begin();
  if (edit) entry.opened = { edit, onCommit };
  return edit;
}

/** What the editor hands each layer child: where to register, and what its render sees. */
export interface LayerHost {
  register(entry: LayerEntry): () => void;
  base: Omit<LayerCtx, 'modifiers'>;
  /** The layer whose gesture is in flight. */
  active: LayerEntry | null;
}

export const LayerHostContext = createContext<LayerHost | null>(null);

function stackOrder(a: LayerEntry, b: LayerEntry): number {
  if (!a.el || !b.el) return 0;
  return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

/**
 * The editor's side of layer registration. `layers()` lists what is registered bottom to top, the order the layers
 * draw in, which is the order their groups sit in the plot. Whatever the editor puts in `onLeaveRef` hears each layer as it
 * unregisters.
 */
export function useLayerRegistry() {
  const entries = useRef(new Set<LayerEntry>());
  const onLeaveRef = useRef<((entry: LayerEntry) => void) | null>(null);
  const register = useCallback((entry: LayerEntry) => {
    entries.current.add(entry);
    return () => {
      entries.current.delete(entry);
      onLeaveRef.current?.(entry);
    };
  }, []);
  const layers = useCallback((): LayerEntry[] => [...entries.current].sort(stackOrder), []);
  return { register, layers, onLeaveRef };
}
