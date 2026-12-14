import { describe, it, expect, vi, beforeAll, afterEach } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { useDepRegistry } from '@weasel-js/routing/react';
import { SceneCanvas, createScene, type FeaturePreset } from '../../index';
import type { CanvasInspection } from './inspection';

beforeAll(() => {
  const proto = HTMLCanvasElement.prototype as unknown as Record<string, unknown>;
  proto.getContext = vi.fn(() => null);
});
afterEach(cleanup);

describe('the inspection dep', () => {
  it('reports a registry change when an action registers and when it leaves', () => {
    let inspection: CanvasInspection | undefined;
    function Probe(): null {
      inspection = useDepRegistry().get('inspection') as CanvasInspection | undefined;
      return null;
    }
    const probe: FeaturePreset = { id: 'probe', components: [Probe] };
    const scene = createScene({ systemLayers: [{ id: 'main' }] });
    render(<SceneCanvas features={[probe]} scene={scene} width={64} height={64} />);
    const heard = vi.fn();
    const off = inspection!.subscribe(heard);
    let unregister = (): void => {};
    act(() => {
      unregister = inspection!.actions()!.register({ id: 'probe.act', label: 'Probe', invoker: { timing: 'immediate', run: vi.fn() } });
    });
    expect(heard).toHaveBeenCalledWith('registry');
    heard.mockClear();
    act(() => unregister());
    expect(heard).toHaveBeenCalledWith('registry');
    off();
  });
});
