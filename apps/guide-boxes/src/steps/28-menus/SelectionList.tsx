import {
  isPageStructure, pageIdOf, pageName, type NodeId, type PlacedPage, type Scene, type SceneNode, type SelectionApi,
} from '@weasel-js/core';
import type { BoxesData } from './drawBox';
import type { BoxesLayer } from './Boxes';

type BoxesScene = Scene<BoxesData, BoxesLayer>;
type BoxesNode = SceneNode<BoxesData, BoxesLayer>;

/** Whether a node is a picture: one holding the kit's image data, which a dropped image file becomes. */
function isPicture(node: BoxesNode): boolean {
  return node.data !== undefined && 'image' in node.data;
}

/** The list's rows: every box, lane, group, and picture, in the order they paint. A page and the page run are
 *  groups too, but they are structure, which is never selected, so they get no row. */
export function listedOf(scene: BoxesScene): BoxesNode[] {
  return scene.nodesOnLayer('boxes').filter((n) => (
    !isPageStructure(n) && (n.kind === 'group' || n.data?.role === 'box' || n.data?.role === 'lane' || isPicture(n))
  ));
}

/** A row's name: a box's label, a lane's title, a group's members' names, or "Picture". */
function nameOf(scene: BoxesScene, node: BoxesNode): string {
  if (node.data?.role === 'lane') return node.data.title;
  if (isPicture(node)) return 'Picture';
  const children = scene.childrenOf(node.id).flatMap((id) => scene.get(id) ?? []);
  if (node.kind === 'group') return `Group (${children.map((child) => nameOf(scene, child)).join(', ')})`;
  const label = children.find((child) => child.data?.role === 'label')?.data;
  return label?.role === 'label' ? label.text : node.id;
}

/** How deep a row is indented: its ancestors, not counting the page and the page run above them. */
function depthOf(scene: BoxesScene, id: NodeId): number {
  return scene.ancestorsOf(id).filter((ancestor) => !isPageStructure(scene.get(ancestor))).length;
}

/** The name of the page a node is on: the nearest page above it in the tree. A node under no page is on none. */
function pageOf(scene: BoxesScene, pages: readonly PlacedPage[], id: NodeId): string {
  const page = pages.find((p) => p.id === pageIdOf(scene, id));
  return page ? pageName(page, page.index) : 'No page';
}

interface SelectionListProps {
  scene: BoxesScene;
  selection: SelectionApi;
  /** The scene's pages, in order. */
  pages: readonly PlacedPage[];
}

/** Every box, lane, group, and picture, with the page it is on, selected by clicking its row under the selection's
 *  click policy. */
export function SelectionList({ scene, selection, pages }: SelectionListProps) {
  return (
    <ol className="boxes-list" aria-label="Boxes">
      {listedOf(scene).map((node) => (
        <li key={node.id} data-depth={depthOf(scene, node.id)}>
          <button
            type="button"
            aria-pressed={selection.contains(node.id)}
            onClick={(e) => selection.applyClick(node.id, { shift: e.shiftKey, meta: e.metaKey, ctrl: e.ctrlKey })}
          >
            {nameOf(scene, node)}
          </button>
          <span className="boxes-list-page">{pageOf(scene, pages, node.id)}</span>
        </li>
      ))}
    </ol>
  );
}
