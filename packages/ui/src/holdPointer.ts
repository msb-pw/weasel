/** Captures the pointer to `el`, so nothing a drag passes over takes a hover or a cursor from it, and answers what lets it
 *  go. For a control drag begun inside its root, which the drag itself leaves uncaptured. */
export function holdPointer(el: Element, pointerId: number): () => void {
  try { el.setPointerCapture?.(pointerId); } catch { /* uncaptured is fine */ }
  return () => {
    try { el.releasePointerCapture?.(pointerId); } catch { /* already gone */ }
  };
}
