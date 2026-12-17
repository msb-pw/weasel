import { createAudioEngine } from '../createAudioEngine';
import type { AudioEngineOptions } from '../types';
import { createFakeAudioContext } from './fakeAudioContext';
import { createFakeProcessor, type FakeProcessor } from './fakeProcessor';
import { installFakeWorklet } from './fakeWorklet';

/** Which a browser runs first once a stall ends: the port's messages or the timer's scheduler pass. It promises neither. */
export type CatchUp = 'messages first' | 'pass first';

/** An engine with worklet voices and the real mixer on the far side of the port, where the audio clock can move while
 *  the main thread does nothing. One bus's processor is run: the first made. Call `restore` when done. */
export async function workletHarness(over: AudioEngineOptions) {
  const ctx = createFakeAudioContext();
  const worklet = installFakeWorklet(ctx);
  let pass: (() => void) | null = null;
  const engine = createAudioEngine({
    context: ctx as never,
    setTimer: (cb) => { pass = cb; return 1; },
    clearTimer: () => { pass = null; },
    synthVoices: 'worklet',
    ...over,
  });
  worklet._load();
  await engine.unlock();
  let processor: FakeProcessor | null = null;
  const flush = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };
  /** The audio clock moves and the processor renders; the main thread does nothing. */
  const stall = (ms: number) => {
    for (let t = 0; t < ms; t += 25) {
      ctx._advance(Math.min(25, ms - t));
      if (!processor && worklet.nodes[0]) processor = createFakeProcessor(ctx, worklet.nodes[0]);
      processor?.render();
    }
  };
  /** The main thread runs again: what was posted to it, and one pass. */
  const wake = async (order: CatchUp = 'messages first') => {
    if (order === 'messages first') processor?.deliver();
    await flush();
    pass?.();
    await flush();
    processor?.deliver();
    await flush();
  };
  const run = async (ms: number) => {
    await flush();
    for (let t = 0; t < ms; t += 25) {
      stall(25);
      await wake();
    }
  };
  return {
    ctx, engine, stall, wake, run, flush,
    node: () => worklet.nodes[0],
    processor: () => processor!,
    restore: () => worklet.restore(),
  };
}
