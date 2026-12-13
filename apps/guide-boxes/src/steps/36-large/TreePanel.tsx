import { asNodeId, type NodeId, type Scene } from '@weasel-js/core';
import { LayerList, type LayerListItem } from '@weasel-js/ui/components/LayerList';
import type { BoxesData } from './drawBox';
import type { BoxesLayer } from './Boxes';

type BoxesScene = Scene<BoxesData, BoxesLayer>;

/** What a scene layer's row id starts with. A node's row has the node's id, and a layer may share a node's name. */
const LAYER_ROW = 'layer:';

/** What a node is besides content: a page, or the run that holds the pages. */
function structureOf(node: { page?: unknown; pageRun?: unknown }): string {
  if (node.pageRun !== undefined) return ' (page run)';
  return node.page !== undefined ? ' (page)' : '';
}

/** A node's row, and under it its children on the same layer, in child order. Its toggles show the node's own
 *  flags, and its label says when the node is a page or the page run. */
function nodeRow(scene: BoxesScene, id: NodeId): LayerListItem {
  const node = scene.get(id)!;
  const children = scene.childrenOf(id).filter((child) => scene.get(child)?.layer === node.layer);
  return {
    id, label: `${id}${structureOf(node)}`, visible: !node.hidden, locked: node.locked === true,
    ...(children.length > 0 ? { children: children.map((child) => nodeRow(scene, child)) } : {}),
  };
}

/** A scene layer's row, holding the layer's nodes as the tree holds them. Its toggles show the layer's flags. */
function layerRow(scene: BoxesScene, layer: BoxesScene['layers'][number]): LayerListItem {
  // The layer's own roots: a node with no parent, or one tagged above its parent's layer.
  const roots = scene.nodesOnLayer(layer.id)
    .filter((node) => node.parent === null || scene.get(node.parent)?.layer !== layer.id);
  return {
    id: `${LAYER_ROW}${layer.id}`, label: `${layer.id} layer`, visible: layer.visible, locked: layer.locked,
    children: roots.map((node) => nodeRow(scene, node.id)),
  };
}

/** The scene's other view, as the kit's layer list: each layer, bottom first, with its nodes nested as the tree
 *  holds them, so the rows read top to bottom in the order they paint. The page run and its pages are nodes like
 *  the rest, so they are listed, with what is on each page under it. A row's checkbox and lock write the flags
 *  of what the row stands for: a layer's through the layer edits, a node's through the node edits. */
export function TreePanel({ scene }: { scene: BoxesScene }) {
  const write = (
    changes: Readonly<Record<string, boolean>>,
    layer: (id: BoxesLayer, on: boolean) => void,
    node: (id: NodeId, on: boolean) => void,
  ) => {
    for (const [row, on] of Object.entries(changes)) {
      if (row.startsWith(LAYER_ROW)) layer(row.slice(LAYER_ROW.length) as BoxesLayer, on);
      else node(asNodeId(row), on);
    }
  };
  return (
    <LayerList
      aria-label="Paint order"
      items={scene.layers.map((layer) => layerRow(scene, layer))}
      onVisibilityChange={(changes) => write(changes, scene.setLayerVisible, (id, on) => scene.setHidden(id, !on))}
      onLockChange={(changes) => write(changes, scene.setLayerLocked, scene.setLocked)}
    />
  );
}
