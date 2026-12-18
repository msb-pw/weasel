#!/usr/bin/env node
// The ambient selection (`SelectionContext`): ms from a canvas's new selection to the reader showing it, with two
// canvases taking turns at 1, 100 and 10,000 ids, and ms from the newer canvas unmounting to the reader showing the
// older one's. React's production build on jsdom. Every variant gets its own process each round and the order rotates,
// so a shared node's load falls on all of them alike. Name one ref twice to read the run's own noise. One JSON line
// per process goes to --out; keep the rows in scripts/bench-selection.runs.jsonl.
//
//   node scripts/bench-selection.mjs --variants before=<ref>,again=<ref>,after=tree --out scripts/bench-selection.runs.jsonl
import { execFileSync } from 'node:child_process';
import { appendFileSync, copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cli } from './lib/help.mjs';

const { values } = cli(import.meta.url, {
  summary: 'Time two canvases publishing 1, 100 and 10,000 selected ids, for the ambient selection in this tree and at any git refs, round by round in processes of their own.',
  options: {
    variants: { type: 'string', placeholder: '<label=ref,…>', default: 'tree=tree', description: 'what to time: a label and a git ref, or `tree` for the working tree' },
    rounds: { type: 'string', placeholder: '<n>', default: '15', description: 'processes per variant' },
    out: { type: 'string', placeholder: '<file>', default: '.bench/selection.runs.jsonl', description: 'where each process appends its row' },
    child: { type: 'string', placeholder: '<module>', description: 'time this bundle and print its row (internal)' },
  },
});

const SIZES = [1, 100, 10_000];
const SOURCE = 'packages/routing/src/ambient/SelectionContext.tsx';
const root = join(import.meta.dirname, '..');
const quantile = (xs, q) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * q)];

/** What each child runs: React, and the selection module under test. */
const entry = (module) => `
  export { createElement, useLayoutEffect, useState } from 'react';
  export { flushSync } from 'react-dom';
  export { createRoot } from 'react-dom/client';
  export * from ${JSON.stringify(module)};
`;

async function measure(bundle) {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<div id="root"></div>');
  Object.assign(globalThis, { window, document: window.document });
  const { createElement: h, createRoot, flushSync, useLayoutEffect, useState, SelectionContextProvider, usePublishSelection, useSelectionContext } =
    await import(pathToFileURL(bundle).href);

  let seen = () => {};
  function Reader() {
    const { selection } = useSelectionContext();
    useLayoutEffect(() => { seen(selection); }, [selection]);
    return null;
  }
  const select = [];
  function Canvas({ at, first }) {
    const [held, setHeld] = useState(first);
    select[at] = setHeld;
    usePublishSelection(held.ids, held.kinds);
    return null;
  }
  let showSecond = () => {};
  function Page({ first }) {
    const [second, setSecond] = useState(true);
    showSecond = setSecond;
    return h(SelectionContextProvider, null, h(Canvas, { at: 0, first: first[0] }), second ? h(Canvas, { at: 1, first: first[1] }) : null, h(Reader));
  }

  /** Runs `write` and waits for the reader to commit `held`'s ids. */
  const until = (held, write) => new Promise((resolve) => {
    seen = (ids) => { if (ids === held.ids) resolve(); };
    flushSync(write);
  });

  const row = {};
  for (const n of SIZES) {
    // Two selections per canvas, apart only in their last id: the worst case for telling them apart.
    const held = [0, 1, 2, 3].map((k) => ({
      ids: Array.from({ length: n }, (_, i) => `node-${i === n - 1 ? `last-${k}` : i}`),
      kinds: Array.from({ length: n }, (_, i) => (i % 3 ? 'rectangle' : 'path')),
    }));
    const mount = createRoot(window.document.getElementById('root'));
    await until(held[1], () => mount.render(h(Page, { first: held })));
    const turns = n === 10_000 ? 120 : 2_000;
    const publish = [];
    // The warm-up begins on each canvas's second selection, since it mounted showing its first.
    for (let i = 2 - 4 * Math.round(turns / 16); i < turns; i++) {
      const at = i & 1;
      const next = held[at + (i & 2)];
      const from = performance.now();
      await until(next, () => select[at](next));
      if (i >= 0) publish.push(performance.now() - from);
    }
    row[`publish/${n}`] = Number(quantile(publish, 0.5).toFixed(5));
    const leave = [];
    // Remounted, the second canvas starts from `held[1]` again.
    await until(held[2], () => showSecond(false));
    await until(held[1], () => showSecond(true));
    for (let i = 0; i < turns / 4; i++) {
      const under = held[i & 1 ? 2 : 0];
      await until(under, () => select[0](under));
      // The second canvas publishes over the first, then goes: the slot falls back to the first's.
      await until(held[3], () => select[1](held[3]));
      const from = performance.now();
      await until(under, () => showSecond(false));
      leave.push(performance.now() - from);
      await until(held[1], () => showSecond(true));
    }
    row[`leave/${n}`] = Number(quantile(leave, 0.5).toFixed(5));
    flushSync(() => mount.unmount());
  }
  return row;
}

if (values.child) {
  console.log(JSON.stringify(await measure(values.child)));
  process.exit(0);
} else {
  const { build } = await import('esbuild');
  const out = join(root, values.out);
  mkdirSync(dirname(out), { recursive: true });
  mkdirSync(join(root, '.bench'), { recursive: true });
  const variants = [];
  for (const [i, v] of values.variants.split(',').entries()) {
    const [label, ref] = v.split('=');
    // Beside the module it stands in for, so its relative imports resolve.
    const source = join(root, dirname(SOURCE), `.bench-selection-${i}.tsx`);
    const path = join(root, '.bench', `selection-${i}.mjs`);
    try {
      if (ref === 'tree') copyFileSync(join(root, SOURCE), source);
      else writeFileSync(source, execFileSync('git', ['show', `${ref}:${SOURCE}`], { cwd: root }));
      await build({
        stdin: { contents: entry(source), resolveDir: root, loader: 'ts' },
        outfile: path, bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'error',
        define: { 'process.env.NODE_ENV': '"production"' },
        banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
        alias: { '@weasel-js/registry': join(root, 'packages/registry/src/index.ts'), '@weasel-js/react': join(root, 'packages/react/src/index.ts') },
      });
    } finally {
      rmSync(source, { force: true });
    }
    variants.push({ label, ref, path, rows: [] });
  }
  const rounds = Number(values.rounds);
  const run = new Date().toISOString();
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < variants.length; i++) {
      const v = variants[(i + round) % variants.length];
      const row = JSON.parse(execFileSync(process.execPath, [import.meta.filename, '--child', v.path], { cwd: root, encoding: 'utf8' }));
      v.rows.push(row);
      appendFileSync(out, `${JSON.stringify({ run, node: hostname().split('.')[0], runtime: process.version, round, label: v.label, ref: v.ref, ...row })}\n`);
    }
    console.log(`onto: progress ${round + 1}/${rounds} rounds`);
  }
  for (const key of Object.keys(variants[0].rows[0])) {
    const cell = (v) => {
      const xs = v.rows.map((r) => r[key]);
      return `${v.label} ${quantile(xs, 0.5)} (${quantile(xs, 0.25)}–${quantile(xs, 0.75)})`;
    };
    console.log(`${key.padEnd(16)}${variants.map((v) => cell(v).padEnd(38)).join('')}`);
  }
}
