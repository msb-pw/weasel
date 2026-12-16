/**
 * Reading and writing a 5,000-item Lottie animation, and writing a 5,000-item label and PDF page. The animation read
 * carries the fields After Effects writes on every item. A label is timed with and without its zip, and the PDF is left
 * uncompressed, so that the writers' own work is most of what is timed.
 */
import type { Clip } from '@weasel-js/animator';
import { PathBuilder } from '@weasel-js/geom';
import { readLottie, writeLottie } from '@weasel-js/lottie';
import { lbxConfig, tapeForWidthMm, writeLbx } from '@weasel-js/p-touch';
import { writePdf } from '@weasel-js/pdf';
import type { DrawCommand } from '@weasel-js/renderer';
import type { SvgNode } from '@weasel-js/svg';
import type { ResolvedRun } from '@weasel-js/text';
import { group } from './group';

const N = 5000;
const at = (i: number): [x: number, y: number] => [(i % 100) * 8, Math.floor(i / 100) * 8];
const still = (k: unknown, ix: number) => ({ a: 0, k, ix });
const fade = { a: 1, k: [{ t: 0, s: [100], o: { x: [0.3], y: [0] }, i: { x: [0.7], y: [1] } }, { t: 60, s: [20] }], ix: 11 };
const named = (nm: string, ix: number) => ({ nm, mn: 'ADBE Vector Item', hd: false, ix });

/** A layer of four items: a group of a rectangle, a fill and a stroke. */
const layer = (i: number) => ({
  ddd: 0, ind: i + 1, ty: 4, nm: `layer ${i}`, sr: 1, ao: 0, ip: 0, op: 60, st: 0, bm: 0,
  ks: { o: i % 10 === 0 ? fade : still(100, 11), r: still(0, 10), p: still([...at(i), 0], 2), a: still([0, 0, 0], 1), s: still([100, 100, 100], 6) },
  shapes: [{
    ty: 'gr', ...named('Group 1', 1), np: 3, cix: 2, bm: 0, it: [
      { ty: 'rc', ...named('Rectangle', 1), d: 1, p: still([0, 0], 3), s: still([6, 6], 2), r: still(0, 4) },
      { ty: 'st', ...named('Stroke', 2), c: still([0, 0, 0, 1], 3), o: still(100, 4), w: still(1, 5), lc: 1, lj: 1, ml: 4, bm: 0 },
      { ty: 'fl', ...named('Fill', 3), c: still([1, 0.5, 0, 1], 4), o: still(100, 5), r: 1, bm: 0 },
      { ty: 'tr', nm: 'Transform', p: still([0, 0], 2), a: still([0, 0], 1), s: still([100, 100], 3), r: still(0, 6), o: still(100, 7), sk: still(0, 4), sa: still(0, 5) },
    ],
  }],
});
const animation = { v: '5.12.0', nm: 'bench', fr: 30, ip: 0, op: 60, w: 800, h: 400, ddd: 0, assets: [], markers: [], layers: Array.from({ length: N / 4 }, (_, i) => layer(i)) };

const square = (i: number) => {
  const [x, y] = at(i);
  return new PathBuilder().moveTo(x, y).lineTo(x + 6, y).lineTo(x + 6, y + 6).build();
};
const nodes = Array.from({ length: N / 10 }, (_, g): SvgNode => ({
  kind: 'group', id: `g${g}`, children: Array.from({ length: 10 }, (_, k): SvgNode => ({
    kind: 'path', id: `p${g * 10 + k}`, path: square(g * 10 + k), fill: { kind: 'solid', color: '#ff8800' },
    stroke: { paint: { kind: 'solid', color: '#000000' }, width: 1, cap: 'round' },
  })),
}));
const clip: Clip = {
  version: 1, loop: true, duration: 2000, tracks: Array.from({ length: N / 10 }, (_, i) => ({
    kind: 'sampled', target: `p${i * 10}.opacity`, keys: [{ t: 0, value: 1 }, { t: 2000, value: 0.2, easing: 'easeInQuad' }],
  })),
};

const ink = { color: '#000000' };
const run = (text: string): ResolvedRun => ({
  text, fontFamily: 'Helvetica', fontSize: 6, fontWeight: 400, fontStyle: 'normal', fill: { paint: ink }, letterSpacing: 0, underline: false,
  strikethrough: false, overline: false, baselineShift: 0,
});
const commands = Array.from({ length: N }, (_, i): DrawCommand => {
  const [x, y] = at(i);
  if (i % 3 === 0) return { kind: 'path', path: { kind: 'rect', x, y, width: 6, height: 6 }, fill: { paint: ink }, stroke: { paint: ink, width: 1 } };
  if (i % 3 === 1) return { kind: 'path', path: square(i), stroke: { paint: ink, width: 1, cap: 'round' } };
  return { kind: 'text', x, y, runs: [run('La'), run('bel')], width: 6, height: 6, style: {}, verticalAlign: 'center' };
});
const paths = commands.filter((c) => c.kind === 'path');
const strokes = [...paths, ...paths].slice(0, N);
const label = { length: 800, tape: tapeForWidthMm(12)!, commands };
const FONTS = { embedding: async () => null, outline: () => null };

const only = process.env.BENCH_ONLY === undefined ? null : new RegExp(process.env.BENCH_ONLY);

group('drawing formats, 5,000 items', (register) => {
  const bench = (name: string, fn: () => void | Promise<void>): void => { if (only === null || only.test(name)) register(name, fn); };
  bench('Lottie read', () => { readLottie(animation); });
  bench('Lottie write', () => { writeLottie(nodes, clip); });
  bench('label objects', async () => { await lbxConfig(label); });
  bench('label file', async () => { await writeLbx(label); });
  bench('PDF write', async () => { await writePdf([{ width: 800, height: 400, commands: strokes }], { fonts: FONTS, compress: false }); });
});
