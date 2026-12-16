import { type RefObject, useMemo, useRef } from 'react';
import type { TargetCanvas } from '../annotations/canvasTarget';
import type { CanvasLayerDescriptor } from '../canvas/useLayerScheduler';
import type { Instrument } from '../instrument/types';

/** What `instrument`'s `canvas` annotation targets read of the trial's canvas, `null` where it declares none, and the
 *  ref the trial keeps its drawn layers in, which an export reads later. */
export function useTargetCanvas(instrument: Instrument, host: RefObject<HTMLElement | null>) {
  const layers = useRef<readonly CanvasLayerDescriptor[]>([]);
  const declared = instrument.canvas;
  const canvas = useMemo<TargetCanvas | null>(
    () =>
      declared ? { ref: host, worldSpec: declared.worldSpec, layers: () => layers.current } : null,
    [declared, host],
  );
  return { canvas, layers };
}
