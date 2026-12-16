import { createHolds, createPart } from '@weasel-js/registry';

const RECHECK_MS = 1000;

/** The checks of a window's document, run together by one timer that stands while there are any. */
const rechecksOf = createPart((view: Window) => {
  let timer = 0;
  const tick = (): void => {
    timer = view.setTimeout(tick, RECHECK_MS);
    if (view.document.visibilityState !== 'hidden') for (const check of [...checks.keys()]) check();
  };
  const checks = createHolds<() => void>(() => {
    if (checks.size === 1) timer = view.setTimeout(tick, RECHECK_MS);
    return () => {
      if (checks.size === 0) view.clearTimeout(timer);
    };
  });
  return checks;
});

/**
 * Calls `check` about once a second until the returned stop, for a layout move nothing reports. Every check on a
 * document shares one timer, so each costs only its own run; they run back to back, so a check should read layout and
 * leave its writes for later. None runs while the document is hidden.
 */
export function recheckSlowly(doc: Document, check: () => void): () => void {
  const view = doc.defaultView;
  return view ? rechecksOf(view).hold(check) : () => {};
}
