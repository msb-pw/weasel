/** An id read of a canvas with a tiled layer names that layer's nodes, though its tiles carry no ids. */
import { afterEach, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { createRef } from 'react';
import { WeaselRenderer } from '@weasel-js/renderer';
import { createGLRecorder } from '@weasel-js/renderer/testing/glRecorder';
import { createScene } from 'core/scene/scene';
import { asNodeId, type RectPose } from 'core/scene/types';
import { SceneCanvas } from './SceneCanvas';
import type { SceneCanvasApi } from './SceneCanvas/sceneProps';

afterEach(() => { vi.restoreAllMocks(); });

it('reads the ids of a tiled layer\'s nodes', async () => {
  const rec = createGLRecorder();
  HTMLCanvasElement.prototype.getContext = (function (this: HTMLCanvasElement, kind: string) {
    if (kind !== 'webgl2') return null;
    return new Proxy(rec.gl, { get: (gl, prop) => (prop === 'canvas' ? this : Reflect.get(gl, prop)) });
  }) as HTMLCanvasElement['getContext'];
  const renderIds = vi.spyOn(WeaselRenderer.prototype, 'renderIds').mockImplementation(() => null as never);
  const scene = createScene<object, 'main', RectPose>({
    systemLayers: [{ id: 'main' }],
    initial: [{ id: asNodeId('a'), kind: 'mark', layer: 'main', pose: { x: 10, y: 10, width: 30, height: 30 }, data: {} }],
  });
  const ref = createRef<SceneCanvasApi>();
  render(<SceneCanvas ref={ref} scene={scene} width={100} height={80} dpr={1} tiles={{ main: { tilePx: 64, fadeMs: 0 } }} />);
  for (let i = 0; i < 10; i++) await act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));
  ref.current!.readIdsSync({ x: 0, y: 0, width: 100, height: 80 });
  const read = JSON.stringify(renderIds.mock.calls[0]![0]);
  expect(read).toContain('"pickId"');
  expect(read).not.toContain('"kind":"tile"');
});
