import { createHolds, type Holds } from '@weasel-js/registry';

const RECHECK_MS = 1000;

/** Each document's checks, run together by one timer of its window's. */
const running = new WeakMap<Document, Holds<() => void>>();

/** Holds of the checks of one document, whose window is `view`: the timer runs while there is any. */
function createRechecks(doc: Document, view: Window): Holds<() => void> {
  let timer = 0;
  const tick = (): void => {
    timer = view.setTimeout(tick, RECHECK_MS);
    if (doc.visibilityState !== 'hidden') for (const check of [...checks.keys()]) check();
  };
  const checks = createHolds<() => void>(() => {
    if (checks.size === 1) timer = view.setTimeout(tick, RECHECK_MS);
    return () => {
      if (checks.size === 0) view.clearTimeout(timer);
    };
  });
  return checks;
}

/**
 * Calls `check` about once a second until the returned stop, for a layout move nothing reports. Every check on a
 * document shares one timer, so each costs only its own run; they run back to back, so a check should read layout and
 * leave its writes for later. None runs while the document is hidden.
 */
export function recheckSlowly(doc: Document, check: () => void): () => void {
  const view = doc.defaultView;
  if (!view) return () => {};
  let checks = running.get(doc);
  if (!checks) {
    checks = createRechecks(doc, view);
    running.set(doc, checks);
  }
  return checks.hold(check);
}
