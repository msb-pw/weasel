// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const VITEST = join(dirname(createRequire(import.meta.url).resolve('vitest/package.json')), 'vitest.mjs');
const PLUGIN = join(import.meta.dirname, 'vitest-resolve-cache-key.ts');

let root: string;
beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'resolve-cache-key-run-')));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

const write = (name: string, text: string) => {
  mkdirSync(dirname(join(root, name)), { recursive: true });
  writeFileSync(join(root, name), text);
};
const link = (to: string, at: string) => {
  rmSync(join(root, at), { recursive: true, force: true });
  mkdirSync(dirname(join(root, at)), { recursive: true });
  symlinkSync(join(root, to), join(root, at));
};

/** An app whose `importer.ts` re-exports `who` from `dep`; `run` gives what a vitest run reads through it. */
function app(): () => string {
  write('app/importer.ts', "export { who } from 'dep';\n");
  write(
    'app/probe.test.ts',
    "import { writeFileSync } from 'node:fs';\nimport { who } from './importer';\n" +
      "test('who', () => writeFileSync(process.env.PROBE_OUT, who));\n",
  );
  write(
    'app/vitest.config.mjs',
    `import { resolveCacheKey } from ${JSON.stringify(PLUGIN)};\n` +
      `export default { plugins: [resolveCacheKey()], test: { globals: true, include: ['probe.test.ts'], fsModuleCache: true, fsModuleCachePath: ${JSON.stringify(join(root, 'cache'))} } };\n`,
  );
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('VITEST') && k !== 'NODE_OPTIONS'));
  return () => {
    const cwd = join(root, 'app');
    execFileSync(process.execPath, [VITEST, 'run', '--root', cwd, '--config', join(cwd, 'vitest.config.mjs')], {
      cwd, env: { ...env, PROBE_OUT: join(root, 'out') }, stdio: 'pipe',
    });
    return readFileSync(join(root, 'out'), 'utf8');
  };
}

const MANIFEST = JSON.stringify({ name: 'dep', type: 'module', exports: { '.': './src/index.ts' } });

describe('an importer cached by one run, read by the next', () => {
  it('loads the package its link points at now', () => {
    for (const who of ['one', 'two']) {
      write(`${who}/package.json`, MANIFEST);
      write(`${who}/src/index.ts`, `export const who = '${who}';\n`);
    }
    const run = app();
    link('one', 'app/node_modules/dep');
    expect(run()).toBe('one');
    link('two', 'app/node_modules/dep');
    expect(run()).toBe('two');
  }, 60_000);

  it('loads the source a link inside the package points at now', () => {
    for (const who of ['one', 'two']) write(`${who}/src/index.ts`, `export const who = '${who}';\n`);
    const run = app();
    write('app/node_modules/dep/package.json', MANIFEST);
    link('one/src', 'app/node_modules/dep/src');
    expect(run()).toBe('one');
    link('two/src', 'app/node_modules/dep/src');
    expect(run()).toBe('two');
  }, 60_000);

  it('loads the entry its package.json names now', () => {
    write('one/package.json', MANIFEST);
    write('one/src/index.ts', "export const who = 'one';\n");
    write('one/src/other.ts', "export const who = 'other';\n");
    const run = app();
    link('one', 'app/node_modules/dep');
    expect(run()).toBe('one');
    write('one/package.json', MANIFEST.replace('index', 'other'));
    expect(run()).toBe('other');
  }, 60_000);
});
