import { describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAnimator } from '@weasel-js/animator/react';
import type { PoseAnimationAdapter } from './poseHelpers';
import { staggerSpringPose } from './staggerSpringPose';
import { createScene } from '../core/scene/scene';
import { effectivePose } from '../core/scene/effectivePose';
import type { NodeId, RectPose } from '../core/scene/types';
import { sceneToAdapter } from '../canvas/sceneAdapter';

interface Pose { x: number }

function setup(ids: string[]) {
  const poses = new Map<string, Pose>(ids.map((id) => [id, { x: 0 }]));
  const adapter = {
    getPose: (id: string) => poses.get(id)!,
    setPose: vi.fn((id: string, pose: Pose) => { poses.set(id, pose); }),
  };
  const cbs: ((t: number) => void)[] = [];
  let clock = 0;
  const { result } = renderHook(() => useAnimator({
    requestFrame: (cb) => { cbs.push(cb); return cbs.length; },
    cancelFrame: () => {},
    now: () => clock,
  }));
  const frame = (t: number) => {
    clock = t;
    const due = cbs.splice(0);
    act(() => { for (const cb of due) cb(t); });
  };
  const geometry = { lerp: (a: Pose, b: Pose, t: number) => ({ x: a.x + (b.x - a.x) * t }) } as never;
  return { adapter, animator: () => result.current, frame, geometry };
}

describe('staggerSpringPose', () => {
  it('springs each item under its own pose key, the delay apart', () => {
    const { adapter, animator, frame, geometry } = setup(['a', 'b']);
    act(() => {
      staggerSpringPose(animator(), adapter, {
        items: ['a', { id: 'b' }], delay: 100, to: (_item, i) => ({ x: 10 * (i + 1) }), geometry,
      });
    });
    expect(animator().isActive('pose:a')).toBe(true);
    expect(animator().isActive('pose:b')).toBe(false);
    frame(0);
    frame(100);
    expect(animator().isActive('pose:b')).toBe(true);
  });

  it('names the stagger by its label and reaches it by its cancel key', () => {
    const { adapter, animator, geometry } = setup(['a']);
    const kinds: string[] = [];
    animator().watch((e) => { kinds.push(`${e.type}:${e.animation.kind}:${e.animation.label ?? ''}`); });
    act(() => {
      staggerSpringPose(animator(), adapter, {
        items: ['a'], delay: 0, to: () => ({ x: 1 }), geometry, label: 'sp', cancelKey: 'fan',
      });
    });
    expect(kinds).toContain('start:stagger:sp');
    expect(animator().isActive('fan')).toBe(true);
  });

  it('refuses an item that names no node', () => {
    const { adapter, animator, geometry } = setup([]);
    expect(() => staggerSpringPose(animator(), adapter, {
      items: [{ name: 'a' }], delay: 0, to: () => ({ x: 1 }), geometry,
    })).toThrow(/string `id` field/);
  });
});

describe('staggerSpringPose with `from`', () => {
  function onScene() {
    const { animator, frame } = setup([]);
    const scene = createScene<object, 'main', RectPose>({ systemLayers: [{ id: 'main' }] });
    const add = (x: number) => scene.add({ kind: 'mark', layer: 'main', pose: { x, y: 0, width: 10, height: 10 }, data: {} });
    const ids = [add(0), add(20)];
    const adapter = sceneToAdapter(scene) as unknown as PoseAnimationAdapter<RectPose>;
    const shown = (id: NodeId) => effectivePose(scene, scene.get(id)!);
    const below = (id: NodeId): RectPose => ({ ...scene.get(id)!.pose, y: 60 });
    const home = (id: NodeId): RectPose => scene.get(id)!.pose;
    return { animator, frame, scene, ids, adapter, shown, below, home };
  }

  it('shows each item at its `from` through its delay, then springs it home', () => {
    const { animator, frame, scene, ids, adapter, shown, below, home } = onScene();
    const entries = scene.historyEntries().length;
    act(() => {
      staggerSpringPose(animator(), adapter, {
        items: ids, delay: 200, from: (id) => below(id), to: (id) => home(id), recordOp: false,
      });
    });
    frame(0);
    frame(100);
    expect(shown(ids[1]!).y).toBe(60);
    expect(scene.get(ids[1]!)!.pose.y).toBe(0);
    expect(shown(ids[0]!).y).toBeLessThan(60);
    frame(300);
    frame(400);
    expect(shown(ids[1]!).y).toBeLessThan(60);
    for (let t = 500; t <= 4000; t += 100) frame(t);
    expect(ids.map((id) => shown(id).y)).toEqual([0, 0]);
    expect(scene.historyEntries().length).toBe(entries);
  });

  it('commits a waiting item where it stands when the stagger is canceled, as a canceled spring does', () => {
    const { animator, frame, scene, ids, adapter, shown, below, home } = onScene();
    let handle!: ReturnType<typeof staggerSpringPose>;
    act(() => {
      handle = staggerSpringPose(animator(), adapter, {
        items: ids, delay: 200, from: (id) => below(id), to: (id) => home(id), recordOp: false,
      });
    });
    frame(0);
    act(() => handle.cancel());
    expect(shown(ids[1]!).y).toBe(60);
    expect(scene.get(ids[1]!)!.pose.y).toBe(60);
    expect(animator().isActive()).toBe(false);
  });
});
