import { isNode } from './domNode';

/** Call `end` once, when the pointer of press `down` is released or canceled, heard on the pressed element's own
 *  document in the capture phase. Another pointer's release is not it. Returns the stop. Pass a React event's
 *  `nativeEvent`. For code that needs only the end of a press; a drag follows its pointer with `openPointerSession`. */
export function onPointerEnd(down: PointerEvent, end: (e: PointerEvent) => void): () => void {
  const { pointerId } = down;
  const doc = (isNode(down.target) ? down.target.ownerDocument : null) ?? document;
  const ended = (e: PointerEvent): void => {
    if (e.pointerId !== pointerId) return;
    stop();
    end(e);
  };
  const stop = (): void => {
    doc.removeEventListener('pointerup', ended, true);
    doc.removeEventListener('pointercancel', ended, true);
  };
  doc.addEventListener('pointerup', ended, true);
  doc.addEventListener('pointercancel', ended, true);
  return stop;
}
