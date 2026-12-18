/** Whether the browser's own `dblclick` after a double click stands for one this channel acted on, which is spent: it is
 *  marked handled, so a container that opens or toggles on double-click leaves it alone. */
export function nativeDoubleClicks(observed: () => boolean) {
  let claimed = false;
  return {
    pressed: (): void => { claimed = false; },
    released: ({ doubleClick }: { doubleClick?: 'handled' | 'unhandled' }): void => {
      if (doubleClick) claimed = doubleClick === 'handled' || observed();
    },
    take(e: MouseEvent): void {
      if (!claimed) return;
      claimed = false;
      e.preventDefault();
    },
  };
}
