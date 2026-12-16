import type { LayerRecord } from './layerTypes';

/**
 * The layer a new top-level node goes on: the first that is unlocked and shown, else the first
 * unlocked, since a locked layer refuses an insert, else the first. `undefined` for a scene with
 * no layers. Every writer that places a node with no parent and no layer of its own defaults here.
 */
export function insertLayerOf<TLayer extends string>(scene: { readonly layers: readonly LayerRecord<TLayer>[] }): TLayer | undefined {
  const { layers } = scene;
  return (layers.find((l) => !l.locked && l.visible) ?? layers.find((l) => !l.locked) ?? layers[0])?.id;
}
