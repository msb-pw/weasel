import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useStoryShow } from './storyShow';

describe('useStoryShow', () => {
  it('answers a show asked for in the same batch as another holder’s release', async () => {
    const host = document.createElement('div');
    const { result } = renderHook(() => useStoryShow(host, false));
    // Awaited outside `act`, which holds the render the answer waits on until its callback is done.
    let shown: Promise<() => void> | undefined;
    act(() => {
      shown = result.current.show();
    });
    const first = await shown!;
    expect(result.current.live).toBe(true);
    let second: Promise<() => void> | undefined;
    act(() => {
      first();
      second = result.current.show();
    });
    const answered = await Promise.race([second!.then(() => true), new Promise((r) => setTimeout(() => r(false), 50))]);
    expect(answered).toBe(true);
  });

  it('answers a show called after the host unmounted', async () => {
    const { result, unmount } = renderHook(() => useStoryShow(document.createElement('div'), false));
    const { show } = result.current;
    unmount();
    const answered = await Promise.race([show().then(() => true), new Promise((r) => setTimeout(() => r(false), 50))]);
    expect(answered).toBe(true);
  });
});
