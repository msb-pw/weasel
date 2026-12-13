import { asNodeId, type Scene, type SceneNode, type SelectionApi } from '@weasel-js/core';
import { ItemList } from '@weasel-js/ui/components/ItemList';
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

/** Every box and group, as the kit's item list. A click on a row, or Enter or Space on it, goes to the selection's
 *  click policy with the modifiers that were held. */
export function SelectionList({ scene, selection }: { scene: BoxesScene; selection: SelectionApi }) {
  return (
    <ItemList
      className="boxes-list"
      containerProps={{ 'aria-label': 'Boxes' }}
      selectionMode="multiple"
      rows={listedOf(scene).map((node) => ({
        id: node.id,
        label: nameOf(scene, node),
        selected: selection.contains(node.id),
        rowProps: { 'data-depth': scene.ancestorsOf(node.id).length },
      }))}
      onAction={(id, _index, mods) => selection.applyClick(asNodeId(id), { shift: mods.shiftKey, meta: mods.metaKey, ctrl: mods.ctrlKey })}
    />
  );
}
