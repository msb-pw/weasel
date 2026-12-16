#!/usr/bin/env node
// What a pointer drag costs in script, on jsdom with React's production build and nothing painted.
//
// `--variants` names git refs (`tree` for the working tree) and times a core canvas: ms per move of one node dragged
// among 200 by the select and move presets, and ms per move of an idle hover over them. Both go through the gesture
// dispatcher, so this is what a change to it costs where it cannot help.
//
// `--arms` times a panel of 200 controls, alike but for what runs their drag: `useEditDrag` (ui, until stage 5 of the
// edit-session spec removed it) or `useControlDrags` with `editRun` (routing). Mount and unmount of the panel, heap held
// per control at rest and once each has been dragged, and ms per move. `Slider` is the kit's own, as that checkout runs
// its drag, and `SliderAndDriver` the same with `useControlDrags` beside it. `Timeline` is one timeline of 200 keys with
// its middle key dragged, ms per move. `SpanStrip` is a panel of 200 strips that seek, and `ToolbarDock` one dock of 200
// bars with its middle bar dragged by its handle: mount and unmount of the dock, and ms per move. `NumberRow` is one slider
// `PropertyField` and `MeshEditor` one mesh of eight patches, each with a native range dragged. `Hud` is a canvas with a
// HUD window moved by its titlebar and a lens whose zoom is dragged along its ring, ms per move of each. `ReorderList`,
// `BarReorder` and `RunScroll` are panels of 200 lists of four rows, bars of four cells and runs of five items, each
// timed as `Slider` is: a row dragged by `useReorderDragList`, a cell by a Cmd-drag, a run scrolled along itself. An arm is the
// working tree's, or with `@<ref>` that git ref's.
//
// Every variant and arm gets a process of its own each round and the order rotates, so a shared node's load falls on
// all alike. Name one twice to read the run's own noise. One JSON line per process goes to --out; keep the rows in
// scripts/bench-control-drags.runs.jsonl.
//
//   node scripts/bench-control-drags.mjs --variants before=<ref>,again=<ref>,after=tree \
//     --arms slider=Slider@<ref>,sliderAgain=Slider@<ref>,sliderAfter=Slider,timeline=Timeline@<ref>,timelineAfter=Timeline \
//     --out scripts/bench-control-drags.runs.jsonl
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { hostname } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cli } from './lib/help.mjs';

const { values } = cli(import.meta.url, {
  summary: 'Time a core canvas drag at any git refs, and a panel of 200 controls dragged by useEditDrag and by useControlDrags, round by round in processes of their own.',
  options: {
    variants: { type: 'string', placeholder: '<label=ref,…>', default: 'tree=tree', description: 'core canvases to time: a label and a git ref, or `tree` for the working tree; empty for none' },
    arms: { type: 'string', placeholder: '<label=arm[@ref],…>', default: 'driver=useControlDrags,slider=Slider,timeline=Timeline', description: 'panels to time: a label and `useEditDrag`, `useControlDrags`, `Slider`, `SliderAndDriver`, `SpanStrip`, `Timeline`, `ToolbarDock`, `NumberRow`, `MeshEditor`, `Hud`, `ReorderList`, `BarReorder` or `RunScroll`, from the working tree or `@<ref>`; empty for none' },
    rounds: { type: 'string', placeholder: '<n>', default: '15', description: 'processes per variant and arm' },
    out: { type: 'string', placeholder: '<file>', default: '.bench/control-drags.runs.jsonl', description: 'where each process appends its row' },
    child: { type: 'string', placeholder: '<module>', description: 'time this bundle and print its row (internal)' },
    arm: { type: 'string', placeholder: '<hook>', description: 'the panel a child times, or none for the canvas (internal)' },
  },
});

const CONTROLS = 200;
const root = join(import.meta.dirname, '..');
const quantile = (xs, q) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length * q)];
const median = (xs) => Number(quantile(xs, 0.5).toFixed(5));
const listOf = (text) => text.split(',').filter(Boolean).map((v) => v.split('='));

const REACT = `
  export { createElement, memo, useRef, useState } from 'react';
  export { flushSync } from 'react-dom';
  export { createRoot } from 'react-dom/client';
`;
const CANVAS = `${REACT}
  export { SceneCanvas, useScene } from '@weasel-js/core';
  export { namedFeatures } from '@weasel-js/editing';
`;
/** The panel's exports from the `packages` directory `src`: `useEditDrag` only where that checkout still has it. */
const PANEL = (src) => `${REACT}
  export { useControlEdits } from ${JSON.stringify(join(src, 'ui/src/useControlEdits.ts'))};
  ${existsSync(join(src, 'ui/src/useEditDrag.ts')) ? `export { useEditDrag } from ${JSON.stringify(join(src, 'ui/src/useEditDrag.ts'))};` : ''}
  export { Slider } from ${JSON.stringify(join(src, 'ui/src/components/Slider/index.ts'))};
  export { Timeline } from ${JSON.stringify(join(src, 'ui/src/components/Timeline/index.ts'))};
  export { SpanStrip } from ${JSON.stringify(join(src, 'ui/src/components/SpanStrip/index.ts'))};
  export { ToolbarDock } from ${JSON.stringify(join(src, 'ui/src/components/ToolbarDock/index.ts'))};
  export { Bar } from ${JSON.stringify(join(src, 'ui/src/components/Bar/index.ts'))};
  export { useReorderDragList } from ${JSON.stringify(join(src, 'ui/src/useReorderDragList.ts'))};
  export { useRunScroll } from ${JSON.stringify(join(src, 'ui/src/components/Along/useRunScroll.ts'))};
  export { lineShape, runPlaces, trackRun } from '@weasel-js/geom';
  export { PropertyField } from ${JSON.stringify(join(src, 'ui/src/components/Properties/index.ts'))};
  export { MeshEditor } from ${JSON.stringify(join(src, 'ui/src/components/MeshEditor/index.ts'))};
  export { seedMeshPatch } from '@weasel-js/renderer/mesh';
  export { icons as uiIcons } from ${JSON.stringify(join(src, 'ui/src/icons.table.ts'))};
  export { IconRegistryProvider } from '@weasel-js/icons/react';
  export { editRun } from '@weasel-js/routing';
  export { useControlDrags } from '@weasel-js/routing/react';
`;
const HUD = `${REACT}
  export { SceneCanvas, useScene } from '@weasel-js/core';
  export { createLoupe } from '@weasel-js/hud';
  export { useHud, useHudContribution } from '@weasel-js/hud/react';
`;

async function page() {
  const { JSDOM } = await import('jsdom');
  const { window } = new JSDOM('<div id="root"></div>', { pretendToBeVisual: true });
  // No frame is ever run: a frame is the renderer's cost, not a move's.
  window.requestAnimationFrame = () => 0;
  window.cancelAnimationFrame = () => {};
  window.HTMLCanvasElement.prototype.getContext = () => null;
  window.Element.prototype.setPointerCapture = () => {};
  window.Element.prototype.releasePointerCapture = () => {};
  for (const key of ['ResizeObserver', 'IntersectionObserver']) window[key] = class { observe() {} unobserve() {} disconnect() {} };
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  window.PointerEvent ??= class PointerEvent extends window.MouseEvent {
    constructor(type, init = {}) { super(type, init); this.pointerId = init.pointerId ?? 0; this.pointerType = init.pointerType ?? ''; }
  };
  for (const key of Object.getOwnPropertyNames(window)) {
    if (!(key in globalThis)) try { globalThis[key] = window[key]; } catch { /* a getter jsdom refuses */ }
  }
  Object.assign(globalThis, {
    window, document: window.document, Event: window.Event, EventTarget: window.EventTarget, KeyboardEvent: window.KeyboardEvent,
    requestAnimationFrame: window.requestAnimationFrame, cancelAnimationFrame: window.cancelAnimationFrame,
    __WEASEL_CORE_VERSION__: 'bench', __WEASEL_BUILD_DATE__: 'bench',
  });
  return window;
}

const settle = () => new Promise((r) => { setTimeout(r, 0); });

const fire = (el, type, x, y, init) =>
  el.dispatchEvent(new window.PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, buttons: 1, clientX: x, clientY: y, ...init }));

/** Each of `n` moves from `step` timed alone, after a tenth as many untimed. */
function timeMoves(n, step) {
  const out = [];
  for (let i = -Math.round(n / 10); i < n; i++) {
    const from = performance.now();
    step(i);
    if (i >= 0) out.push(performance.now() - from);
  }
  return out;
}

async function canvas(bundle) {
  await page();
  const { createElement: h, createRoot, flushSync, SceneCanvas, useScene, namedFeatures } = await import(pathToFileURL(bundle).href);
  const items = Array.from({ length: CONTROLS }, (_, i) => ({
    id: `n${i}`, data: {}, pose: { x: (i % 20) * 40, y: Math.floor(i / 20) * 40, width: 30, height: 30 },
  }));
  let scene;
  const features = namedFeatures('select', 'move');
  function Page() {
    scene = useScene({ items });
    return h(SceneCanvas, { scene, width: 800, height: 400, dpr: 1, features });
  }
  flushSync(() => createRoot(window.document.getElementById('root')).render(h(Page)));
  await settle();
  const el = window.document.querySelector('canvas');
  const hover = timeMoves(2_000, (i) => fire(el, 'pointermove', 5 + ((i + 500) % 700), 15, { buttons: 0 }));
  fire(el, 'pointerdown', 15, 15);
  await settle();
  const drag = timeMoves(4_000, (i) => fire(el, 'pointermove', 40 + ((i + 500) % 600), 40 + (i & 63)));
  fire(el, 'pointerup', 300, 100);
  await settle();
  const pose = scene.get('n0').pose;
  if (pose.x < 100) throw new Error(`the drag moved nothing: ${JSON.stringify(pose)}`);
  return { 'canvas/drag move': median(drag), 'canvas/hover move': median(hover) };
}

function panelOf(m, arm) {
  const { createElement: h, useRef, useState, useControlEdits, useEditDrag, useControlDrags, editRun, Slider, SpanStrip } = m;
  const dom = (ref, shown, more) => h('div', { ref, className: 'track', ...more },
    h('div', { className: 'fill', style: { width: `${shown}%` } }),
    h('div', { className: 'thumb', role: 'slider', tabIndex: 0, 'aria-valuenow': shown, style: { left: `${shown}%` } }));
  const from = (value, x0) => (x) => Math.max(0, Math.min(100, value + x - x0));
  const slider = ({ value, onInput, onChange }) => h(Slider, {
    min: 0, max: 100, step: 1, thumbs: [{ value, label: 'x' }], onInput: (t) => onInput(t[0].value), onChange: (t) => onChange(t[0].value),
  });
  const CONTROL = {
    SpanStrip: ({ value, onInput }) => h(SpanStrip, { className: 'track', spans: STRIP, at: value, 'aria-label': 'x', onSeek: onInput }),
    Slider: (props) => {
      const ref = useRef(null);
      return h('div', { ref }, slider(props));
    },
    SliderAndDriver: (props) => {
      const ref = useRef(null);
      useControlDrags(ref, [{ id: 'move', label: 'Move', opens: 'press', begin: () => null }]);
      return h('div', { ref }, slider(props));
    },
    useEditDrag: ({ value, onInput, onChange }) => {
      const ref = useRef(null);
      const { shown, edits } = useControlEdits(value, { onInput, onChange });
      const drag = useEditDrag();
      return dom(ref, shown, { onPointerDown: (e) => {
        const edit = edits.begin();
        const at = from(value, e.clientX);
        if (edit) drag.start(e.currentTarget, e, edit, (ev) => at(ev.clientX));
      } });
    },
    useControlDrags: ({ value, onInput, onChange }) => {
      const ref = useRef(null);
      const { shown, edits } = useControlEdits(value, { onInput, onChange });
      useControlDrags(ref, [{ id: 'move', label: 'Move', opens: 'press', begin: (press) => {
        const edit = edits.begin();
        const at = from(value, press.at.x);
        return edit && editRun(edit, (to) => at(to.x));
      } }]);
      return dom(ref, shown);
    },
  }[arm];
  function Row() {
    const [value, setValue] = useState(50);
    return h(CONTROL, { value, onInput: setValue, onChange: setValue });
  }
  return ({ n }) => h('div', null, Array.from({ length: n }, (_, i) => h(Row, { key: i })));
}

/**
 * The panels whose drag begins on something inside the control and moves no value: how each is pressed, and where
 * jsdom's missing layout puts its parts. `moved` says whether the drag that was timed did anything.
 */
const ITEMS = {
  ReorderList: {
    on: '[data-at="0"]',
    of: ({ createElement: h, useState, useReorderDragList }) => function List() {
      const [order, setOrder] = useState(['a', 'b', 'c', 'd']);
      const drag = useReorderDragList({
        items: order.map((id) => ({ id, label: id })), selectedIds: [], axis: 'x',
        onReorder: ([id], to) => { setOrder([...order.slice(0, to).filter((x) => x !== id), id, ...order.slice(to).filter((x) => x !== id)]); },
      });
      return h('div', { ref: drag.containerProps.ref, className: 'track', 'data-done': order.join('') },
        order.map((id, i) => h('div', { key: id, 'data-at': i, ...drag.rowProps(id, i), className: drag.state.targetIndex === i ? 'drop' : undefined }, id)));
    },
    moved: (done) => done === 'bcda',
  },
  BarReorder: {
    on: '[data-bar-unit]', mods: { metaKey: true },
    of: ({ createElement: h, useState, Bar }) => function Row() {
      const [order, setOrder] = useState({});
      return h('div', { className: 'track', 'data-done': (order[''] ?? []).join('') },
        h(Bar, { label: 'x', order, onReorder: setOrder }, ['a', 'b', 'c', 'd'].map((key) => h('button', { key, type: 'button' }, key))));
    },
    moved: (done) => done === 'bcda',
  },
  RunScroll: {
    on: 'button',
    of: ({ createElement: h, useRef, useRunScroll, lineShape, runPlaces, trackRun }) => {
      const run = trackRun(lineShape({ x: 0, y: 0 }, { x: 100, y: 0 }));
      const lengths = [60, 60, 60, 60, 60];
      const keyOf = (el) => el.getAttribute('data-key');
      return function Run() {
        const root = useRef(null);
        const { offset, ...handlers } = useRunScroll({ root, keyOf, run, total: 360, lengths, spots: () => runPlaces(lengths, 15, 100, 'start', 0) });
        return h('div', { ref: root, className: 'track', 'data-done': offset, ...handlers },
          lengths.map((_, i) => h('button', { key: i, type: 'button', 'data-key': i, style: { left: i * 75 - offset } }, i)));
      };
    },
    moved: (done) => Number(done) > 0,
  },
};

/** The box of the `i`th part of a row laid out 40 px apart. */
function partBox() {
  const at = this.getAttribute('data-at') ?? (this.hasAttribute('data-bar-unit') ? [...this.parentElement.children].filter((el) => el.hasAttribute('data-bar-unit')).indexOf(this) : null);
  const [left, width] = at === null ? [0, 0] : [Number(at) * 40, 40];
  return { left, right: left + width, top: 0, bottom: 20, width, height: 20, x: left, y: 0 };
}

/** 100 ms of strip in two spans. */
const STRIP = [{ id: 'a', label: 'a', ms: 60 }, { id: 'b', label: 'b', ms: 40 }];

async function panel(bundle, arm) {
  await page();
  const m = await import(pathToFileURL(bundle).href);
  const { createElement: h, createRoot, flushSync } = m;
  const items = ITEMS[arm];
  const Item = items?.of(m);
  const Panel = items ? ({ n }) => h('div', null, Array.from({ length: n }, (_, i) => h(Item, { key: i }))) : panelOf(m, arm);
  if (items) window.Element.prototype.getBoundingClientRect = partBox;
  const at = createRoot(window.document.getElementById('root'));
  /** Runs a commit and the passive effects it leaves, which is where a listener is attached and taken off. */
  const commit = (el) => {
    const from = performance.now();
    flushSync(() => at.render(el));
    flushSync(() => {});
    return performance.now() - from;
  };
  const mount = [];
  const unmount = [];
  for (let i = -15; i < 60; i++) {
    const up = commit(h(Panel, { n: CONTROLS }));
    await settle();
    const down = commit(null);
    await settle();
    if (i >= 0) { mount.push(up); unmount.push(down); }
  }
  const heap = async () => {
    for (let i = 0; i < 4; i++) { await settle(); globalThis.gc(); }
    return process.memoryUsage().heapUsed;
  };
  const N = CONTROLS * 5;
  const empty = await heap();
  commit(h(Panel, { n: N }));
  const atRest = await heap();
  const tracks = () => [...window.document.querySelectorAll(arm.startsWith('Slider') ? '[role=slider]' : '.track')];
  const held = tracks();
  for (const el of held) {
    const on = items ? el.querySelector(items.on) : el;
    const to = items ? 70 : 12;
    fire(on, 'pointerdown', 10, 10, items?.mods);
    fire(on, 'pointermove', to, 10, items?.mods);
    fire(on, 'pointerup', to, 10, { buttons: 0, ...items?.mods });
  }
  flushSync(() => {});
  held.length = 0;
  const used = await heap();
  commit(null);
  await settle();
  commit(h(Panel, { n: CONTROLS }));
  await settle();
  const row = {
    'panel/mount': median(mount), 'panel/unmount': median(unmount), 'panel/mount+unmount': median(mount.map((up, i) => up + unmount[i])),
    'panel/heap KB': Number(((atRest - empty) / N / 1024).toFixed(3)), 'panel/heap KB, dragged': Number(((used - empty) / N / 1024).toFixed(3)),
  };
  // jsdom lays nothing out, and a slider or a strip reads its place from its box: 200 px for 100 units.
  if (arm.startsWith('S')) window.Element.prototype.getBoundingClientRect = () => ({ left: 0, right: 200, top: 0, bottom: 20, width: 200, height: 20, x: 0, y: 0 });
  const track = tracks()[CONTROLS / 2];
  if (items) {
    const on = track.querySelector(items.on);
    fire(on, 'pointerdown', 150, 10, items.mods);
    fire(window.document, 'pointermove', 120, 10, items.mods);
    const moves = timeMoves(4_000, (i) => { flushSync(() => { fire(window.document, 'pointermove', 30 + ((i + 500) % 110), 10, items.mods); }); });
    const end = arm === 'RunScroll' ? 30 : 155;
    fire(window.document, 'pointermove', end, 10, items.mods);
    fire(window.document, 'pointerup', end, 10, { buttons: 0, ...items.mods });
    flushSync(() => {});
    const done = track.closest('[data-done]').getAttribute('data-done');
    if (!items.moved(done)) throw new Error(`the drag ended at ${done}`);
    row['panel/move'] = median(moves);
    return row;
  }
  fire(track, 'pointerdown', 10, 10);
  const moves = timeMoves(4_000, (i) => { flushSync(() => { fire(track, 'pointermove', 12 + ((i + 500) % 30), 10); }); });
  fire(track, 'pointerup', 30, 10, { buttons: 0 });
  flushSync(() => {});
  const now = (track.closest('[role=slider]') ?? track.querySelector('[role=slider]')).getAttribute('aria-valuenow');
  if (now !== (arm.startsWith('Slider') ? '60' : arm === 'SpanStrip' ? '15' : '70')) throw new Error(`the drag ended at ${now}`);
  row['panel/move'] = median(moves);
  return row;
}

/** One `Timeline` of 200 keys on one lane, its middle key dragged: ms per move, each rendered. */
async function timeline(bundle) {
  await page();
  const { createElement: h, createRoot, flushSync, useState, Timeline, IconRegistryProvider, uiIcons } = await import(pathToFileURL(bundle).href);
  // 500 px for 1000 ms, as jsdom lays nothing out: 2 ms a pixel.
  window.Element.prototype.getBoundingClientRect = () => ({ left: 0, right: 500, top: 0, bottom: 20, width: 500, height: 20, x: 0, y: 0 });
  const keys = Array.from({ length: CONTROLS }, (_, i) => ({ t: i * 5, value: i }));
  let committed = null;
  function Page() {
    const [tracks, setTracks] = useState(() => [{ kind: 'sampled', label: 'x', keys, onTick: () => {} }]);
    return h(IconRegistryProvider, { icons: [uiIcons] }, h(Timeline, {
      tracks, duration: 1000, playhead: 0, onSeek: () => {}, onInput: setTracks,
      onChange: (next) => { committed = next; setTracks(next); },
    }));
  }
  flushSync(() => createRoot(window.document.getElementById('root')).render(h(Page)));
  await settle();
  const key = window.document.querySelectorAll('[data-testid="timeline-key"]')[CONTROLS / 2];
  // The key at 500 ms sits at 250 px; past the drag threshold before timing.
  fire(key, 'pointerdown', 250, 10);
  fire(window.document, 'pointermove', 270, 10);
  const moves = timeMoves(4_000, (i) => { flushSync(() => { fire(window.document, 'pointermove', 260 + ((i + 500) % 30), 10); }); });
  fire(window.document, 'pointerup', 290, 10, { buttons: 0 });
  flushSync(() => {});
  const moved = committed?.[0].keys.find((k) => k.value === CONTROLS / 2)?.t;
  if (moved !== 580) throw new Error(`the key ended at ${moved}`);
  return { 'timeline/move': median(moves) };
}

/** A HUD window moved by its titlebar, and a lens's zoom dragged from stop to stop: ms per move of each. */
async function hud(bundle) {
  await page();
  // The HUD's font never arrives: nothing is drawn.
  globalThis.fetch = () => new Promise(() => {});
  const { createElement: h, createRoot, flushSync, useRef, SceneCanvas, useScene, createLoupe, useHud, useHudContribution } = await import(pathToFileURL(bundle).href);
  let on;
  let api;
  function Page() {
    const ref = useRef(null);
    api = ref;
    on = useHud(ref);
    const contribution = useHudContribution();
    const scene = useScene({ items: [] });
    return h(SceneCanvas, { ref, scene, width: 800, height: 400, dpr: 1, layers: {}, ambient: [contribution] });
  }
  flushSync(() => createRoot(window.document.getElementById('root')).render(h(Page)));
  await settle();
  const el = window.document.querySelector('canvas');
  const win = on.window({ id: 'w', title: 'W', x: 500, y: 40, width: 120, height: 100 });
  const lens = createLoupe({
    hud: on, canvas: el, source: [], bounds: { x: 100, y: 100, width: 100, height: 100 }, factor: 4, requestRedraw: () => api.current.requestRedraw(),
  });
  fire(el, 'pointerdown', 540, 50);
  await settle();
  const moved = timeMoves(4_000, (i) => fire(el, 'pointermove', 550 + ((i + 500) % 60), 60 + (i & 63)));
  fire(el, 'pointerup', 560, 70, { buttons: 0 });
  await settle();
  if (win.bounds.x < 505) throw new Error(`the window ended at ${JSON.stringify(win.bounds)}`);
  // On the ring 14 px outside the lens, clockwise from 12 o'clock: the zoom's stops run from 266 degrees to 176.
  const onRing = (deg) => [150 + 64 * Math.sin((deg * Math.PI) / 180), 150 - 64 * Math.cos((deg * Math.PI) / 180)];
  fire(el, 'pointermove', ...onRing(236), { buttons: 0 });
  fire(el, 'pointerdown', ...onRing(236));
  await settle();
  const zoomed = timeMoves(4_000, (i) => fire(el, 'pointermove', ...onRing(180 + ((i + 500) % 80))));
  fire(el, 'pointermove', ...onRing(176));
  fire(el, 'pointerup', ...onRing(176), { buttons: 0 });
  await settle();
  if (lens.factor !== 64) throw new Error(`the zoom ended at ${lens.factor}`);
  return { 'hud/window move': median(moved), 'hud/zoom move': median(zoomed) };
}

/** One `ToolbarDock` of 200 bars in one row, 10 px each: mounting it, and ms per move of its middle bar, each rendered. */
async function dock(bundle) {
  await page();
  const { createElement: h, createRoot, flushSync, useState, ToolbarDock, Bar, IconRegistryProvider, uiIcons } = await import(pathToFileURL(bundle).href);
  const boxOf = (left, width) => ({ left, right: left + width, top: 0, bottom: 30, width, height: 30, x: left, y: 0 });
  const bars = Array.from({ length: CONTROLS }, (_, i) => ({
    id: `b${i}`, label: `b${i}`, docks: ['top'], render: () => h(Bar, { label: `b${i}`, lead: 'label' }, h('button', { type: 'button' }, 'go')),
  }));
  const docks = [{ id: 'top', edge: 'top' }];
  const order = [];
  window.Element.prototype.getBoundingClientRect = function () {
    const id = this.getAttribute('data-dock-bar');
    return id === null ? boxOf(0, CONTROLS * 10) : boxOf((order.at(-1) ?? bars.map((b) => b.id)).indexOf(id) * 10, 10);
  };
  function Page() {
    const [layout, setLayout] = useState(() => ({ docks: { top: [bars.map((b) => b.id)] }, floating: {} }));
    return h(IconRegistryProvider, { icons: [uiIcons] }, h(ToolbarDock, {
      docks, bars, layout, movable: true, onLayoutChange: (next) => { order.push(next.docks.top[0]); setLayout(next); },
    }));
  }
  const at = createRoot(window.document.getElementById('root'));
  const times = [];
  for (let i = -3; i < 12; i++) {
    const from = performance.now();
    flushSync(() => at.render(h(Page)));
    flushSync(() => {});
    await settle();
    const up = performance.now() - from;
    const then = performance.now();
    flushSync(() => at.render(null));
    flushSync(() => {});
    if (i >= 0) times.push(up + performance.now() - then);
    await settle();
  }
  flushSync(() => at.render(h(Page)));
  await settle();
  const handle = window.document.querySelectorAll('[data-dock-handle]')[CONTROLS / 2];
  fire(handle, 'pointerdown', 1005, 10);
  fire(window.document, 'pointermove', 1020, 10);
  const moves = timeMoves(400, (i) => { flushSync(() => { fire(window.document, 'pointermove', 1100 + ((i + 500) % 300), 10); }); });
  fire(window.document, 'pointerup', 1201, 10, { buttons: 0 });
  flushSync(() => {});
  if (order.length !== 1 || order[0].indexOf(`b${CONTROLS / 2}`) !== 119) throw new Error(`the bar ended at ${order[0]?.indexOf(`b${CONTROLS / 2}`)}`);
  return { 'dock/mount+unmount': median(times), 'dock/move': median(moves) };
}

/** One control with a native range in it, dragged: ms per move, each rendered. */
async function nativeRange(bundle, arm) {
  await page();
  const { createElement: h, createRoot, flushSync, useState, PropertyField, MeshEditor, seedMeshPatch, IconRegistryProvider, uiIcons } = await import(pathToFileURL(bundle).href);
  let committed = null;
  function Page() {
    const [value, setValue] = useState(() => {
      if (arm === 'NumberRow') return 20;
      const mesh = seedMeshPatch('#3366ccff');
      return { ...mesh, patches: Array.from({ length: 8 }, () => mesh.patches[0]) };
    });
    const edits = { value, onInput: setValue, onChange: (next) => { committed = next; setValue(next); } };
    return h(IconRegistryProvider, { icons: [uiIcons] }, arm === 'NumberRow'
      ? h(PropertyField, { kind: 'number', control: 'slider', label: 'x', min: 0, max: 100, ...edits })
      : h(MeshEditor, edits));
  }
  flushSync(() => createRoot(window.document.getElementById('root')).render(h(Page)));
  await settle();
  const range = window.document.querySelector('input[type=range]');
  const { set } = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
  const slide = (to) => {
    fire(range, 'pointermove', to, 10);
    set.call(range, String(to));
    range.dispatchEvent(new window.Event('input', { bubbles: true }));
  };
  fire(range, 'pointerdown', 10, 10);
  const moves = timeMoves(4_000, (i) => { flushSync(() => slide(30 + ((i + 500) % 30))); });
  fire(range, 'pointerup', 59, 10, { buttons: 0 });
  flushSync(() => {});
  if (committed === null) throw new Error('the drag committed nothing');
  return { [`${arm === 'NumberRow' ? 'number row' : 'mesh editor'}/move`]: median(moves) };
}

async function bundle(dir, contents, outfile) {
  const { build } = await import('esbuild');
  await build({
    // Vite's asset URLs, which the HUD loads its font by.
    plugins: [{
      name: 'url',
      setup(b) {
        b.onResolve({ filter: /\?url$/ }, ({ path }) => ({ path, namespace: 'url' }));
        b.onLoad({ filter: /.*/, namespace: 'url' }, () => ({ contents: 'export default ""' }));
      },
    }],
    stdin: { contents, resolveDir: dir, loader: 'ts' },
    outfile, bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true' },
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
    loader: { '.css': 'empty', '.woff2': 'empty', '.svg': 'text', '.wasm': 'binary' },
    // Each class is its own name: the bar reads one as it loads.
    plugins: [{
      name: 'css-modules',
      setup: (b) => b.onLoad({ filter: /\.module\.css$/ }, () => ({ contents: 'export default new Proxy({}, { get: (_, key) => String(key) });', loader: 'js' })),
    }],
    // Every workspace package from that checkout's source, by its own paths.
    tsconfig: join(dir, 'tsconfig.base.json'),
  });
}

/** A checkout of `ref`'s packages, made under .bench unless it is the working tree. */
function treeAt(ref, i) {
  if (ref === 'tree') return root;
  const dir = join(root, '.bench', `control-drags-${i}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const tar = join(dir, 'packages.tar');
  execFileSync('git', ['archive', '-o', tar, ref, 'packages', 'tsconfig.base.json'], { cwd: root });
  execFileSync('tar', ['-xf', tar, '-C', dir]);
  rmSync(tar);
  return dir;
}

if (values.child) {
  const { arm } = values;
  const alone = { Hud: hud, Timeline: timeline, ToolbarDock: dock, NumberRow: nativeRange, MeshEditor: nativeRange };
  const child = arm ? (alone[arm] ?? panel)(values.child, arm) : canvas(values.child);
  console.log(JSON.stringify(await child));
  process.exit(0);
} else {
  const out = join(root, values.out);
  mkdirSync(dirname(out), { recursive: true });
  mkdirSync(join(root, '.bench'), { recursive: true });
  const runs = [];
  for (const [i, [label, ref]] of listOf(values.variants).entries()) {
    const path = join(root, '.bench', `control-drags-canvas-${i}.mjs`);
    await bundle(treeAt(ref, i), CANVAS, path);
    runs.push({ group: 'canvas', label, of: ref === 'tree' ? 'tree' : execFileSync('git', ['rev-parse', ref], { cwd: root, encoding: 'utf8' }).trim(), args: ['--child', path], rows: [] });
  }
  // `label=arm` times the working tree's panel, and `label=arm@ref` the panel at a git ref.
  const panels = new Map();
  for (const [label, spec] of listOf(values.arms)) {
    const [arm, ref = 'tree'] = spec.split('@');
    // A bundle of its own, so a panel's heap holds no HUD.
    const of = arm === 'Hud' ? `hud@${ref}` : ref;
    if (!panels.has(of)) {
      const path = join(root, '.bench', `control-drags-panel-${panels.size}.mjs`);
      const dir = treeAt(ref, `panel-${panels.size}`);
      await bundle(dir, arm === 'Hud' ? HUD : PANEL(join(dir, 'packages')), path);
      panels.set(of, path);
    }
    runs.push({ group: 'panel', label, of: spec, args: ['--child', panels.get(of), '--arm', arm], rows: [] });
  }
  const rounds = Number(values.rounds);
  const run = new Date().toISOString();
  for (let round = 0; round < rounds; round++) {
    for (let i = 0; i < runs.length; i++) {
      const v = runs[(i + round) % runs.length];
      const row = JSON.parse(execFileSync(process.execPath, ['--expose-gc', import.meta.filename, ...v.args], { cwd: root, encoding: 'utf8' }));
      v.rows.push(row);
      appendFileSync(out, `${JSON.stringify({ run, node: hostname().split('.')[0], runtime: process.version, round, label: v.label, of: v.of, ...row })}\n`);
    }
    console.log(`onto: progress ${round + 1}/${rounds} rounds`);
  }
  for (const group of ['canvas', 'panel']) {
    const these = runs.filter((v) => v.group === group);
    for (const key of [...new Set(these.flatMap((v) => v.rows.flatMap((r) => Object.keys(r))))]) {
      const cell = (v) => {
        const xs = v.rows.map((r) => r[key]).filter((x) => x !== undefined);
        return xs.length ? `${v.label} ${quantile(xs, 0.5)} (${quantile(xs, 0.25)}–${quantile(xs, 0.75)})` : `${v.label} –`;
      };
      console.log(`${key.padEnd(26)}${these.map((v) => cell(v).padEnd(40)).join('')}`);
    }
  }
}
