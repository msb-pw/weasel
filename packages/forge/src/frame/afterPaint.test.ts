import { afterEach, describe, expect, it, vi } from 'vitest';
import { afterPaint } from './afterPaint';

describe('afterPaint', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete (document as { fonts?: unknown }).fonts;
    delete (document as { visibilityState?: unknown }).visibilityState;
  });

  const setVisibility = (state: DocumentVisibilityState) => {
    Object.defineProperty(document, 'visibilityState', { value: state, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  };

  /** Fonts that are ready, and frame callbacks held until `runFrame`. */
  function stubFrames() {
    Object.defineProperty(document, 'fonts', { value: { ready: Promise.resolve() }, configurable: true });
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
    vi.stubGlobal('cancelAnimationFrame', () => {});
    return {
      runFrame: () => {
        for (const callback of frames.splice(0)) callback(0);
      },
    };
  }

  it('waits past the frame callback for the frame to paint', async () => {
    const { runFrame } = stubFrames();
    const done = vi.fn();
    afterPaint(document.createElement('div'), done);
    await Promise.resolve();
    runFrame();
    expect(done).not.toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('finishes without a frame in a hidden document, which runs none', async () => {
    stubFrames();
    setVisibility('hidden');
    const done = vi.fn();
    afterPaint(document.createElement('div'), done);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('finishes when its document is hidden while it waits for a frame', async () => {
    stubFrames();
    const done = vi.fn();
    afterPaint(document.createElement('div'), done);
    await Promise.resolve();
    setVisibility('hidden');
    expect(done).toHaveBeenCalledTimes(1);
  });
});
