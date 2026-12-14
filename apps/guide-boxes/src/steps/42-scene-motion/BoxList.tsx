import { asNodeId, type NodeId, type Scene, type SelectionApi } from '@weasel-js/core';
import { ItemList } from '@weasel-js/ui/components/ItemList';
import type { BoxesLayer } from '../40-export/Boxes';
import type { BoxesData } from '../40-export/drawBox';

type BoxesScene = Scene<BoxesData, BoxesLayer>;

/** Every box, in paint order, named by its label. */
function boxesOf(scene: BoxesScene): { id: NodeId; name: string }[] {
  return scene.nodesOnLayer('boxes').flatMap((node) => {
    if (node.data?.role !== 'box') return [];
    const label = scene.childrenOf(node.id).map((id) => scene.get(id)?.data).find((data) => data?.role === 'label');
    return [{ id: node.id, name: label?.role === 'label' ? label.text : node.id }];
  });
}

interface BoxListProps {
  scene: BoxesScene;
  selection: SelectionApi;
  /** Told the box a row's click, Enter, or Space picked. */
  onPick: (id: NodeId) => void;
}

/** The boxes as the kit's item list, each row marked while its box is selected. */
export function BoxList({ scene, selection, onPick }: BoxListProps) {
  return (
    <ItemList
      containerProps={{ 'aria-label': 'Boxes' }}
      selectionMode="single"
      rows={boxesOf(scene).map(({ id, name }) => ({ id, label: name, selected: selection.contains(id) }))}
      onAction={(id) => onPick(asNodeId(id))}
    />
  );
}
