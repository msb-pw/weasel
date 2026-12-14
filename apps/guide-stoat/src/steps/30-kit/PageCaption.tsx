import { useEffect, useRef } from 'react';
import { pageName, viewWorldToScreen, type PlacedPage, type SceneCanvasApi, type View } from '@weasel-js/core';

/** A DOM caption naming a page, pinned to its top-left corner and moved with the view rather than by React. */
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
  return <div ref={ref} className="stoat-page-caption">{pageName(page, page.index)}</div>;
}
