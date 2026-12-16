/** A real canvas's reflection holds the bindings its presets bring beside its tools. */
import { cleanup, render } from '@testing-library/react';
import { SceneCanvas, useScene, type ToolsApi } from '@weasel-js/core';
import * as presets from '@weasel-js/editing/presets';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { stubWebGL } from '../testing/mountCanvas';
import { toolSlotOf, useToolReflection, type ToolReflection } from './useToolReflection';

let restore: () => void;
beforeAll(() => { restore = stubWebGL(); });
afterAll(() => restore());
afterEach(cleanup);

const FEATURES = [presets.draw];

let seen: ToolReflection;
let renders = 0;

/** A canvas whose select tool options are new each render, as a host writes them inline. */
function Reflected({ onReport }: { onReport?: (api: ToolsApi) => void }) {
  const scene = useScene<object, 'main', { x: number; y: number; width: number; height: number }>({ systemLayers: [{ id: 'main' }] });
  seen = useToolReflection();
  renders += 1;
  return (
    <SceneCanvas
      scene={scene} width={100} height={100} features={FEATURES} selectTool={{ move: { behaviors: [{ onMove: () => undefined }] } }}
      onToolsCreated={(api, entries) => { onReport?.(api); seen.onToolsCreated(api, entries); }}
    />
  );
}

const ownersOf = (actionId: string): string[] => seen.routes.filter((r) => r.actionId === actionId).map((r) => r.ownerId);

describe('useToolReflection over presets.draw', () => {
  it('lists the move, clone, resize, and rotate bindings, under the entry that brings each', () => {
    render(<Reflected />);
    for (const actionId of ['move', 'clone', 'resize', 'rotate']) {
      const owners = ownersOf(actionId);
      expect(owners, actionId).not.toEqual([]);
      for (const id of owners) {
        expect(toolSlotOf(seen.slots, id)).toBe('contribution');
        expect(seen.tools.map((t) => t.id)).toContain(id);
      }
    }
    expect(toolSlotOf(seen.slots, 'select')).toBe('registry');
    expect(seen.conflicts).toEqual([]);
  });

  it('settles, though its select tool options are new each render', () => {
    renders = 0;
    const report = vi.fn();
    const view = render(<Reflected onReport={report} />);
    const [mounted, reports] = [renders, report.mock.calls.length];
    view.rerender(<Reflected onReport={report} />);
    expect(renders).toBe(mounted + 1);
    expect(report).toHaveBeenCalledTimes(reports);
  });
});
