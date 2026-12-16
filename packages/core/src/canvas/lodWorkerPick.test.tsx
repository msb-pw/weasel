/**
 * Defect 8 of `docs/superpowers/specs/2026-12-15-drawn-walk-design.md`: a press on a group drawn as one box, on a
 * canvas the page paints and on one a worker does. The page case is the control.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import { createScene } from 'core/scene/scene';
import { asNodeId } from 'core/scene/types';
import { SceneCanvas } from './SceneCanvas';
import type { FeaturePreset } from './SceneCanvas/features';
import type { PresetBuildContext } from './SceneCanvas/presetBuild';

vi.mock('@weasel-js/renderer', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@weasel-js/renderer')>()),
  WeaselRenderer: class {
    render(): void {}
    lastFrameStats() { return { retained: { composited: 0, declined: 0 } }; }
    resize(): void {}
    dispose(): void {}
  },
}));

beforeEach(() => {
  const proto = HTMLCanvasElement.prototype as unknown as Record<string, unknown>;
  proto.getContext = (kind: string) => (kind === 'webgl2' ? { enable: () => {} } : null);
  proto.setPointerCapture = () => {};
  proto.releasePointerCapture = () => {};
  proto.transferControlToOffscreen = () => ({});
});

const box = (width: number) => ({ x: 10, y: 10, width, height: width });
const fill = { paint: { kind: 'solid' as const, color: '#336699' } };

/** What a press lands on over a group of 10 px, collapsed below 24, that holds one mark. */
async function pressedOn(worker?: () => Worker): Promise<string[]> {
  const scene = createScene<object, 'main', ReturnType<typeof box>>({ systemLayers: [{ id: 'main' }] });
  const g = scene.add({ id: asNodeId('g'), kind: 'group', layer: 'main', pose: box(10), data: { background: fill } });
  scene.add({ id: asNodeId('m'), kind: 'mark', layer: 'main', parent: g, pose: { x: 0, y: 0, width: 10, height: 10 }, data: { shape: 'rect', fill } });
  let ctx!: PresetBuildContext;
  const spy: FeaturePreset = { id: 'spy', build: (c) => { ctx = c; return {}; } };
  render(
    <SceneCanvas scene={scene as never} width={100} height={100} dpr={1} features={[spy]}
      layers={{ scene: { lod: { collapseBelowPx: 24 } } } as never} {...(worker ? { worker } : {})} />,
  );
  await act(() => new Promise<void>((r) => requestAnimationFrame(() => r())));
  return ctx.pick.everyIn({ x: 15, y: 15 });
}

describe('a press on a group drawn as its box', () => {
  it('lands on the group where the page paints', async () => {
    expect(await pressedOn()).toEqual(['g']);
  });

  it.fails('8: lands on it where a worker paints', async () => {
    const worker = { postMessage() {}, addEventListener() {}, removeEventListener() {}, terminate() {} } as unknown as Worker;
    expect(await pressedOn(() => worker)).toEqual(['g']);
  });
});
