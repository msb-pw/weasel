import { useInsertionEffect, useMemo } from 'react';
import { viewToMat3, type DrawCommand, type WeaselRenderer } from '@weasel-js/renderer';
import type { Rect } from '@weasel-js/geom';
import type { View } from 'core/viewport/view';
import type { CanvasIdReadOptions } from './canvasExtension';
import type { IdReaders } from './useCanvasHandle';

/** The last frame a canvas painted, as an id read draws it: with no layer from tiles, whose pixels carry no ids. */
export interface IdFrame {
  renderer: WeaselRenderer;
  commands: () => readonly DrawCommand[];
  view: View;
}

/** Publish the canvas's id reads of `lastRef`'s frame into `readIdsRef`. */
export function useIdReaders(lastRef: { readonly current: IdFrame | null }, readIdsRef: { current: IdReaders }): void {
  const readers = useMemo<IdReaders>(() => {
    const live = () => {
      const last = lastRef.current;
      return last && !last.renderer.isContextLost() ? last : null;
    };
    const args = (last: IdFrame, rect: Rect, options?: CanvasIdReadOptions) =>
      [last.commands() as DrawCommand[], viewToMat3(last.view), { rect, minAlpha: options?.minAlpha, exclude: options?.exclude }] as const;
    return {
      readIds: (rect, options) => {
        const last = live();
        return last ? last.renderer.renderIdsAsync(...args(last, rect, options)) : Promise.resolve(null);
      },
      readIdsSync: (rect, options) => {
        const last = live();
        if (!last) return null;
        return last.renderer.backend === 'webgpu' ? null : last.renderer.renderIds(...args(last, rect, options));
      },
    };
  }, [lastRef]);
  useInsertionEffect(() => {
    readIdsRef.current = readers;
  });
}
