import { useCallback, useEffect, useRef, useState } from 'react';
import { afterPaint } from '../frame/afterPaint';

/**
 * Whether a story host renders its content: while it is near the viewport, or while a caller of `show` holds it.
 * `show` resolves once the content has painted, with the release.
 */
export function useStoryShow(
  host: HTMLElement | null,
  inView: boolean,
): { live: boolean; show: () => Promise<() => void> } {
  const [held, setHeld] = useState(0);
  const [waiters] = useState<(() => void)[]>(() => []);
  // Set while the host is unmounted, so a `show` called then answers at once rather than waiting on an effect.
  const gone = useRef(false);
  // Bumped by every `show`, so a waiter is picked up even when a release in the same batch leaves `held` unchanged.
  const [asked, setAsked] = useState(0);
  const live = inView || held > 0;

  const show = useCallback(
    () =>
      new Promise<() => void>((resolve) => {
        if (gone.current) {
          resolve(() => {});
          return;
        }
        let released = false;
        const release = () => {
          if (released) return;
          released = true;
          setHeld((n) => n - 1);
        };
        waiters.push(() => resolve(release));
        setHeld((n) => n + 1);
        setAsked((n) => n + 1);
      }),
    [waiters],
  );

  useEffect(() => {
    if (!host || !live || waiters.length === 0) return;
    const waiting = waiters.splice(0);
    let settled = false;
    const cancel = afterPaint(host, () => {
      settled = true;
      for (const resolve of waiting) resolve();
    });
    return () => {
      cancel();
      if (!settled) waiters.unshift(...waiting);
    };
  }, [host, live, asked, waiters]);

  // A caller still waiting when the host goes finds it gone rather than hanging.
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      for (const resolve of waiters.splice(0)) resolve();
    };
  }, [waiters]);

  return { live, show };
}
