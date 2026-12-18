import { createToastQueue, ToastRegion } from '@weasel-js/ui/components/Toast';
import { useEffect, useState } from 'react';

/** What `@weasel-js/labkit/vite`'s `labStale` dispatches on the window, as its `STALE_EVENT`: written out here, since
 *  that module is the server's. */
const STALE_EVENT = 'lab:stale';

// One function for good: a new one each render would listen again, behind the other labs, and have two of them ask.
const reloadPage = (): void => location.reload();

/**
 * Offers a reload when the dev server has a newer version of this page that it cannot put in place, in a toast that
 * stays until it is answered. Taking the event (`preventDefault`) is what keeps the page where it is. Of several labs
 * on a page, one says it.
 */
export function StaleNotice({ reload = reloadPage }: { reload?: () => void }) {
  // A queue of the lab's own: the app may draw the default one in a region already.
  const [queue] = useState(createToastQueue);
  const [stale, setStale] = useState(false);
  useEffect(() => {
    const onStale = (e: Event): void => {
      if (e.defaultPrevented) return;
      e.preventDefault();
      setStale(true);
      queue.add('info', 'New version available', {
        id: STALE_EVENT,
        ttlMs: null,
        action: { label: 'Reload', onPress: reload },
      });
    };
    window.addEventListener(STALE_EVENT, onStale);
    return () => window.removeEventListener(STALE_EVENT, onStale);
  }, [queue, reload]);
  return stale ? <ToastRegion queue={queue} refusals={false} /> : null;
}
