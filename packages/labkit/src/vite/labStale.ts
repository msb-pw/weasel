import type { HotPayload, Plugin } from 'vite';

/** The event a reload is turned into: sent by the server, and then dispatched on the page's window. */
export const STALE_EVENT = 'lab:stale';

const CLIENT = 'virtual:weasel-labkit/stale.js';

// A page with no lab to ask, or none mounted yet, reloads as vite would have had it.
const CLIENT_SOURCE = `import.meta.hot?.on(${JSON.stringify(STALE_EVENT)}, (detail) => {
  const heard = !window.dispatchEvent(new CustomEvent(${JSON.stringify(STALE_EVENT)}, { detail, cancelable: true }));
  if (!heard) location.reload();
});
`;

/** The file whose edit `payload` reloads the page for; undefined for any other message, and for a reload the page cannot
 *  do without: vite's own, when it re-bundles dependencies or rereads a tsconfig, names no file, and an HTML page's
 *  edit is that page's to load. */
function editedFile(payload: HotPayload): string | undefined {
  if (payload.type !== 'full-reload') return undefined;
  const file = payload.triggeredBy;
  return file?.endsWith('.html') ? undefined : file;
}

/**
 * Keeps a lab on screen through an edit vite can't hot-swap, such as one to an instrument's file. Vite would reload
 * the page, and with it every trial's clock and view; with this, `<Lab>` shows a toast offering the reload instead.
 * Styles and components go on updating in place. A page showing no lab reloads as before, and so does every page
 * when the server restarts.
 *
 * The page hears of it through a script this adds to the HTML vite serves, so a server rendering its own passes it
 * through `server.transformIndexHtml`.
 */
export function labStale(): Plugin {
  return {
    name: 'weasel-labkit-stale',
    apply: 'serve',
    configureServer(server) {
      const { hot } = server.environments.client;
      const send = hot.send.bind(hot) as (...args: unknown[]) => void;
      hot.send = (...args: unknown[]): void => {
        const [payload] = args;
        const file = typeof payload === 'object' ? editedFile(payload as HotPayload) : undefined;
        if (file === undefined) send(...args);
        else send({ type: 'custom', event: STALE_EVENT, data: { file } });
      };
    },
    resolveId: (id) => (id === CLIENT ? id : undefined),
    load: (id) => (id === CLIENT ? CLIENT_SOURCE : undefined),
    transformIndexHtml(_html, { server }) {
      if (!server) return undefined;
      const src = `${server.config.base}@id/${CLIENT}`;
      return [{ tag: 'script', attrs: { type: 'module', src }, injectTo: 'head' }];
    },
  };
}
