import type { Scene } from '@weasel-js/core';
import type { BoxesData } from './drawBox';
import type { BoxesLayer } from './Boxes';

/** What a node is besides content: a page, or the run that holds the pages. */
function structureOf(node: { page?: unknown; pageRun?: unknown }): string {
  if (node.pageRun !== undefined) return ' (page run)';
  return node.page !== undefined ? ' (page)' : '';
}

/** The scene's other view: each layer, bottom first, with its nodes in the order they paint. The page run and its
 *  pages are nodes like the rest, so they are listed, with what is on each page under it. */
export function TreePanel({ scene }: { scene: Scene<BoxesData, BoxesLayer> }) {
  return (
    <ol className="boxes-tree" aria-label="Paint order">
      {scene.layers.map((layer) => (
        <li key={layer.id}>
          <div className="boxes-tree-layer">
            {layer.id}
            <label>
              <input type="checkbox" aria-label={`Show ${layer.id}`} checked={layer.visible} onChange={(e) => scene.setLayerVisible(layer.id, e.target.checked)} />
              Show
            </label>
            <label>
              <input type="checkbox" aria-label={`Lock ${layer.id}`} checked={layer.locked} onChange={(e) => scene.setLayerLocked(layer.id, e.target.checked)} />
              Lock
            </label>
          </div>
          <ol>
            {scene.nodesOnLayer(layer.id).map((node) => (
              <li key={node.id} className="boxes-tree-node" data-depth={scene.ancestorsOf(node.id).length}>
                {node.id}{structureOf(node)}{scene.isLocked(node.id) ? ' (locked)' : ''}
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}
