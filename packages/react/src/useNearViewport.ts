import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { recheckSlowly } from './slowRecheck';

const meets = (box: DOMRectReadOnly, area: DOMRectReadOnly): boolean =>
  box.bottom >= area.top && box.top <= area.bottom && box.right >= area.left && box.left <= area.right;

/** Observes `el` within `margin` of its document's viewport, reporting through `setNear`; returns the stop. */
function observeNear(el: Element, margin: string, setNear: (near: boolean) => void): () => void {
  const doc = el.ownerDocument;
  const win = doc.defaultView;
  // A fresh observe always reports, wherever the element is.
  const recheck = () => {
    observer.unobserve(el);
    observer.observe(el);
  };
  let last: { root: DOMRectReadOnly; near: boolean } | undefined;
  const recheckMoved = () => {
    if (last && meets(el.getBoundingClientRect(), last.root) !== last.near) recheck();
  };
  // While nothing of it intersects, a clip can hide every move from the observer, so ask again on each scroll, and
  // look once a second for a move layout made. What a late answer holds back or keeps is clipped away meanwhile.
  let stopSlow: (() => void) | undefined;
  const watch = (on: boolean) => {
    if (on === (stopSlow !== undefined)) return;
    if (on) {
      stopSlow = recheckSlowly(doc, recheckMoved);
      doc.addEventListener('scroll', recheck, { capture: true, passive: true });
      win?.addEventListener('resize', recheck);
    } else {
      stopSlow?.();
      stopSlow = undefined;
      doc.removeEventListener('scroll', recheck, { capture: true });
      win?.removeEventListener('resize', recheck);
    }
  };
  // Entries queued before `disconnect()` still arrive, and would re-add the scroll listener and wake the observer.
  let live = true;
  const observer = new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      if (!entry || !live) return;
      const root = entry.rootBounds;
      const near = root ? meets(entry.boundingClientRect, root) : entry.isIntersecting;
      last = root ? { root, near } : undefined;
      setNear(near);
      watch(Boolean(root) && !entry.isIntersecting);
    },
    { root: doc, rootMargin: margin },
  );
  observer.observe(el);
  return () => {
    live = false;
    observer.disconnect();
    watch(false);
  };
}

const subscribeNever = (): (() => void) => () => {};
const cannotObserve = (): boolean => typeof IntersectionObserver === 'undefined';
// A server render answers `initial`, as hydration's first render must, whatever the server lacks.
const serverCannotObserve = (): boolean => false;

/**
 * Whether `ref`'s element lies within `margin` (a CSS `rootMargin`) of its document's viewport; true where the
 * browser cannot say. It follows the element both ways: it turns false again once the element moves away.
 * Decided by where the element is, not by whether any of it shows: `isIntersecting` is false too for an element an
 * `overflow` ancestor clips away, as a narrow tile does to its content while the tiling changes. `initial` is
 * the answer before the browser has given one: false for content too costly to mount everywhere at once. It is
 * also what a server render answers, so hydration starts from the markup the server sent.
 */
export function useNearViewport(ref: RefObject<Element | null>, margin: string, initial = true): boolean {
  const [near, setNear] = useState(initial);
  const blind = useSyncExternalStore(subscribeNever, cannotObserve, serverCannotObserve);
  const watched = useRef<{ el: Element | null; margin: string; stop?: () => void }>({ el: null, margin });
  // After every commit: an element the ref took on later, or swapped in, is observed in its turn.
  useEffect(() => {
    const w = watched.current;
    const el = ref.current;
    if (el === w.el && margin === w.margin) return;
    w.stop?.();
    w.el = el;
    w.margin = margin;
    w.stop = el && typeof IntersectionObserver !== 'undefined' ? observeNear(el, margin, (n) => setNear(n)) : undefined;
  });
  useEffect(() => () => {
    const w = watched.current;
    w.stop?.();
    w.el = null;
    w.stop = undefined;
  }, []);
  return near || blind;
}
