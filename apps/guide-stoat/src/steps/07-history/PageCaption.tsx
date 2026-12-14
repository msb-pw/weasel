import { useEffect, useRef } from 'react';
import { viewWorldToScreen, type PlacedPage, type SceneCanvasApi, type View } from '@weasel-js/core';

/** A DOM caption pinned to the page's top-left corner, moved with the view rather than by React. */
export function PageCaption({ canvas, page }: { canvas: SceneCanvasApi | null; page: PlacedPage }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!canvas || !el) return;
    const place = (view: View) => {
      const at = viewWorldToScreen(view, page);
      el.style.setProperty('--at-x', `${at.x}px`);
      el.style.setProperty('--at-y', `${at.y}px`);
    };
    place(canvas.getView());
    return canvas.subscribeView(place);
  }, [canvas, page]);
  return <div ref={ref} className="stoat-page-caption">Page 1</div>;
}
