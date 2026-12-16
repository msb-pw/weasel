const PRESSED = new Set<Element>();

/** Marks whether a pointer is down on a kit range, from its press to its release. */
export function markPressed(range: Element, pressed: boolean): void {
  if (pressed) PRESSED.add(range);
  else PRESSED.delete(range);
}

/** Whether a pointer is down on a kit range in `root`, or on `root` itself: its drag may not have sent anything yet, and a
 *  control around it refuses its own steps from the press on. */
export function rangePressedIn(root: Element | null): boolean {
  if (root === null) return false;
  for (const range of PRESSED) if (root.contains(range)) return true;
  return false;
}
