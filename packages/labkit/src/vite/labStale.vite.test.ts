// @vitest-environment node
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { createServer as createHttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer, type HotPayload, type PluginOption, type ViteDevServer } from 'vite';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { labStale } from './labStale';

/** A server over `root` with no socket and no watcher, and every message it sends a page. The tests tell it of edits. */
let root: string;
let server: ViteDevServer | undefined;

beforeAll(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'labkit-stale-')));
  writeFileSync(
    join(root, 'index.html'),
    '<!doctype html><script type="module" src="/main.js"></script>',
  );
  writeFileSync(
    join(root, 'main.js'),
    "import './instrument.js';\nimport './part.js';\nimport './lab.css';\n",
  );
  writeFileSync(join(root, 'instrument.js'), 'export const instrument = 1;\n');
  writeFileSync(join(root, 'part.js'), 'export const part = 1;\nimport.meta.hot?.accept();\n');
  writeFileSync(join(root, 'lab.css'), 'a { color: red }\n');
});
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 3 }));
afterEach(async () => {
  await server?.close();
  server = undefined;
});

async function serve(plugins: PluginOption[]) {
  const sent: HotPayload[] = [];
  // Listed first, so it wraps the channel beneath the plugin: what it hears is what would reach the page.
  const spy: PluginOption = {
    name: 'spy',
    configureServer: ({ environments }) => {
      environments.client.hot.send = (payload: HotPayload | string) => {
        sent.push(payload as HotPayload);
      };
    },
  };
  server = await createServer({
    root,
    base: '/gg/',
    configFile: false,
    plugins: [spy, ...plugins],
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
    logLevel: 'silent',
  });
  const { client } = server.environments;
  for (const url of ['/main.js', '/instrument.js', '/part.js', '/lab.css']) {
    await client.transformRequest(url);
  }
  const edit = async (file: string): Promise<HotPayload[]> => {
    sent.length = 0;
    server?.watcher.emit('change', join(root, file));
    await expect.poll(() => sent.length).toBeGreaterThan(0);
    return [...sent];
  };
  return { server, client, sent, edit };
}

it('turns the reload an edited file asks for into an event naming the file', async () => {
  const bare = await serve([]);
  expect((await bare.edit('instrument.js')).map((p) => p.type)).toEqual(['full-reload']);
  await server?.close();

  const { edit } = await serve([labStale()]);
  expect(await edit('instrument.js')).toEqual([
    { type: 'custom', event: 'lab:stale', data: { file: join(root, 'instrument.js') } },
  ]);
});

it('leaves a hot update alone, of a module that takes its own and of a stylesheet', async () => {
  const { edit } = await serve([labStale()]);
  for (const file of ['part.js', 'lab.css']) {
    expect((await edit(file)).map((p) => p.type)).toEqual(['update']);
  }
});

it('lets through a reload no edit asked for, an HTML page, and a plugin event', async () => {
  const { client, sent } = await serve([labStale()]);
  const reload = { type: 'full-reload', path: '*' } as const;
  const page = {
    type: 'full-reload',
    path: '/index.html',
    triggeredBy: join(root, 'index.html'),
  } as const;
  sent.length = 0;
  client.hot.send(reload);
  client.hot.send(page);
  client.hot.send('some:event', { n: 1 });
  expect(sent).toEqual([reload, page, 'some:event']);
});

it('puts a script in each page that hands the event to the window, and reloads where nothing takes it', async () => {
  const { server: vite } = await serve([labStale()]);
  const html = await vite.transformIndexHtml('/index.html', '<!doctype html><head></head>');
  const src = /src="(\/gg\/@id\/virtual:weasel-labkit\/stale\.js)"/.exec(html)?.[1];
  expect(src).toBeDefined();
  const http = createHttpServer(vite.middlewares);
  await new Promise<void>((done) => http.listen(0, '127.0.0.1', done));
  const { port } = http.address() as AddressInfo;
  const code = await (await fetch(`http://127.0.0.1:${port}${src}`)).text();
  http.close();
  // Vite gives a module its `import.meta.hot` only where it finds the name in the code it serves.
  expect(code).toContain('createHotContext');
  expect(code).toContain('"lab:stale"');
  expect(code).toContain('location.reload()');
});
