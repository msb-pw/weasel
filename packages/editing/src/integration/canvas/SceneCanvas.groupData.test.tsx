/** The data a group made by the kit's Group action holds comes from the canvas's `insertNodeFactories`. */
import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { useActionsRegistry } from '@weasel-js/routing/react';
import type { ActionsRegistry, SelectionApi } from '@weasel-js/routing';
import { asNodeId, SceneCanvas, type InsertNodeFactories } from '@weasel-js/core';
import { createScene } from '@weasel-js/core/engine';
import { useSelection } from '@weasel-js/editing';
import { groupPreset } from '../../presets/edit';

beforeAll(() => {
  const proto = HTMLCanvasElement.prototype as unknown as Record<string, unknown>;
  proto.getContext = vi.fn(() => null);
});
afterEach(() => cleanup());

type P = { x: number; y: number; width: number; height: number };

function grouped(factories?: InsertNodeFactories) {
  const scene = createScene<unknown, 'main', P>({ systemLayers: [{ id: 'main' }] });
  scene.add({ id: asNodeId('a'), kind: 'mark', layer: 'main', pose: { x: 0, y: 0, width: 10, height: 10 }, data: {} });
  scene.add({ id: asNodeId('b'), kind: 'mark', layer: 'main', pose: { x: 20, y: 0, width: 10, height: 10 }, data: {} });
  let sel!: SelectionApi;
  let actions!: ActionsRegistry;
  function Grab() {
    actions = useActionsRegistry()!;
    return null;
  }
  function Canvas() {
    sel = useSelection({ mode: 'multiple', scene });
    return (
      <SceneCanvas features={[groupPreset]} scene={scene} layers={{}} width={100} height={100} selection={sel}
        {...(factories ? { insertNodeFactories: factories } : {})}>
        <Grab />
      </SceneCanvas>
    );
  }
  render(<Canvas />);
  act(() => { sel.set([asNodeId('a'), asNodeId('b')]); });
  act(() => { actions.trigger('group'); });
  const [id] = sel.get();
  return scene.get(id!)!;
}

describe('a group the Group action makes', () => {
  it("takes its data from the canvas's `group` insert factory, handed the members and their box", () => {
    const group = grouped({
      group: (bounds, extras) => ({ data: { role: 'group', members: extras.members, width: bounds.width } }),
    });
    expect(group.kind).toBe('group');
    expect(group.data).toEqual({ role: 'group', members: ['a', 'b'], width: 30 });
  });

  it('has empty data with no factory for it', () => {
    expect(grouped().data).toEqual({});
  });
});
