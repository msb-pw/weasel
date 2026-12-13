import type { Scene, SceneNode, SelectionApi } from '@weasel-js/core';
import type { BoxesData } from './drawBox';
import type { BoxesLayer } from './Boxes';

type BoxesScene = Scene<BoxesData, BoxesLayer>;
type BoxesNode = SceneNode<BoxesData, BoxesLayer>;

/** The list's rows: every box and group, in the order they paint. */
export function listedOf(scene: BoxesScene): BoxesNode[] {
  return scene.nodesOnLayer('boxes').filter((n) => n.data.role === 'box' || n.data.role === 'group');
}

/** A row's name: a box's label, or a group's members' names. */
function nameOf(scene: BoxesScene, node: BoxesNode): string {
  const children = scene.childrenOf(node.id).flatMap((id) => scene.get(id) ?? []);
  if (node.data.role === 'group') return `Group (${children.map((child) => nameOf(scene, child)).join(', ')})`;
  const label = children.find((child) => child.data.role === 'label')?.data;
  return label?.role === 'label' ? label.text : node.id;
}

/** Every box and group, selected by clicking its row under the selection's click policy. */
export function SelectionList({ scene, selection }: { scene: BoxesScene; selection: SelectionApi }) {
  return (
    <ol className="boxes-list" aria-label="Boxes">
      {listedOf(scene).map((node) => (
        <li key={node.id} data-depth={scene.ancestorsOf(node.id).length}>
          <button
            type="button"
            aria-pressed={selection.contains(node.id)}
            onClick={(e) => selection.applyClick(node.id, { shift: e.shiftKey, meta: e.metaKey, ctrl: e.ctrlKey })}
          >
            {nameOf(scene, node)}
          </button>
        </li>
      ))}
    </ol>
  );
}
