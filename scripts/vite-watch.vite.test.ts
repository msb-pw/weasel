// @vitest-environment node
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, type Plugin, type ViteDevServer } from 'vite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { devWatch, unwatched } from './vite-watch.ts';

// `a.js` waits on the gate mid-evaluation, then imports `b.js` through the runner, as forge's frame config does.
const gate = globalThis as { viteWatchGate?: Promise<void> };

/** Restarts the server on a change, as `prebundleWorkspace` does on a package edit. */
function restartOnChange(restarted: (server: ViteDevServer) => void): Plugin {
  return {
    name: 'test:restart-on-change',
    configureServer(server) {
      server.watcher.on('change', () => void server.restart().then(() => restarted(server)));
    },
  };
}

describe('a one-shot server loading through a dev config', () => {
  let root: string;
  let server: ViteDevServer | undefined;
  let open: () => void;

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), 'vite-watch-')));
    writeFileSync(join(root, 'a.js'), 'await globalThis.viteWatchGate;\nexport const b = (await import("./b.js")).b;\n');
    writeFileSync(join(root, 'b.js'), 'export const b = 1;\n');
    gate.viteWatchGate = new Promise((done) => (open = done));
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    open();
    delete gate.viteWatchGate;
    await server?.close();
    server = undefined;
    rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  });

  const serve = (plugins: Plugin[]) =>
    createServer({
      root,
      configFile: false,
      plugins,
      server: { middlewareMode: true, hmr: false, ws: false, watch: null },
      appType: 'custom',
      optimizeDeps: { noDiscovery: true },
      logLevel: 'silent',
    });

  it('fails a load in flight when a file change restarts it', async () => {
    let restarted!: () => void;
    const restart = new Promise<void>((done) => (restarted = done));
    server = await serve([restartOnChange(() => restarted())]);
    const load = server.ssrLoadModule('/a.js');
    server.watcher.emit('change', join(root, 'b.js'));
    await restart;
    open();
    await expect(load).rejects.toThrow(/transport was disconnected|module runner has been closed/);
  });

  it('watches nothing under devWatch, so no file can restart it mid-load', async () => {
    server = await serve([devWatch(), unwatched(), restartOnChange(() => {})]);
    expect(server.config.server.watch).toBeNull();
    expect(server.watcher.getWatched()).toEqual({});
    const load = server.ssrLoadModule('/a.js');
    open();
    expect((await load).b).toBe(1);
  });

  it('watches nothing under devWatch alone when WEASEL_UNWATCHED is set, as the Playwright suites set it', async () => {
    vi.stubEnv('WEASEL_UNWATCHED', '1');
    server = await serve([devWatch()]);
    expect(server.config.server.watch).toBeNull();
    expect(server.watcher.getWatched()).toEqual({});
  });
});
