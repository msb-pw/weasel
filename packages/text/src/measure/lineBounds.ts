/**
 * A box no smaller than a text's line boxes, without laying the text out: for
 * an index or a pick that has to know where ten thousand texts might be to
 * rule most of them out.
 *
 * It adds up the advances of the text's own characters, each looked up once a
 * face, and wraps only at spaces before a letter or digit. Real wrapping has every one of those
 * breaks to choose from and more, so it needs no more lines, but for a word
 * wider than the box, which counts here as every line it could fill.
 *
 * What shaping may add is allowed for with a margin, and what it may do to a
 * script that is joined or reordered is not guessed at: such text, like text
 * with tabs, case mapping or emoji, has no cheap bound, and the caller lays it
 * out.
 */
import {
  cachedFontVariant, faceGeneration, glyphMetricsOf, resolveGlyph, type FontStyle,
} from '@weasel-js/font';
import type { Rect } from '@weasel-js/geom';
import { resolveScreenLength } from '@weasel-js/paint';
import type { StyledRun } from '../runs';
import { resolveRunFace } from '../runs/resolveRuns';
import { DEFAULT_TEXT_STYLE, type TextStyle } from '../textStyle';
import { registeredShaper } from '../layout/shaperRegistry';
import type { TextPose } from '../pose';

/** What kerning and a shaper may add to the sum of a line's advances: a share of it, and ems. */
const SHAPED = 1.1, SHAPED_EM = 0.5;
/** What a line holding faces of different ascents may stand taller than its line height, in ems. */
const MIXED_EM = 1.5;
/** The average advance, in ems, no text is taken to exceed by {@link roughLineBounds}, and the ems added for a short one. */
const ROUGH_EM = 4, ROUGH_EXTRA_EM = 12;

/** The advances of one face's characters, in ems, filled in as they are met: NaN for one not measured yet. */
interface Advances {
  family: string;
  weight: number;
  style: FontStyle;
  latin: Float64Array;
  rest: Map<number, number>;
  /** A character was served by another face, whose ascent may differ. */
  mixed: boolean;
}

const LATIN = 0x250;
/** From here up a script may be shaped into something its characters' own advances do not bound. */
const SHAPED_SCRIPTS = 0x590;
const CJK = 0x2e80, CJK_END = 0xd7a4;

let faces = new Map<string, Advances>();
let facesGeneration = -1;
let last: Advances | null = null;

function advancesOf(family: string, weight: number, style: FontStyle): Advances {
  const generation = faceGeneration();
  if (generation !== facesGeneration) {
    faces = new Map();
    facesGeneration = generation;
    last = null;
  }
  if (last !== null && last.family === family && last.weight === weight && last.style === style) return last;
  const key = `${family}\n${weight}\n${style}`;
  let face = faces.get(key);
  if (face === undefined) {
    face = { family, weight, style, latin: new Float64Array(LATIN).fill(Number.NaN), rest: new Map(), mixed: false };
    faces.set(key, face);
  }
  return last = face;
}

/** How far `cp` advances in `face`, in ems, as layout measures it. */
function measure(face: Advances, cp: number): number {
  const { family, weight, style } = face;
  const resolved = cachedFontVariant(family, weight, style);
  const metrics = glyphMetricsOf(resolved);
  let em = 0;
  if (metrics && cp === 32) {
    const space = metrics.advanceOf(32);
    em = space === null ? 0.25 : space / metrics.size;
  } else if (metrics) {
    // A soft hyphen draws a hyphen where a line wraps at it.
    const drawn = cp === 0xad ? 0x2010 : cp;
    const hit = resolveGlyph(resolved, family, weight, style, drawn, false) ?? (drawn !== cp ? resolveGlyph(resolved, family, weight, style, 0x2d, false) : null);
    if (hit) {
      em = hit.advance / hit.metrics.size;
      if (hit.metrics !== metrics) face.mixed = true;
    }
  }
  if (cp < LATIN) face.latin[cp] = em;
  else face.rest.set(cp, em);
  return em;
}

const isBreak = (c: number): boolean => (c >= 10 && c <= 13) || c === 0x85 || c === 0x2028 || c === 0x2029;

/** The lines being filled, in world units: one object every call rewrites. */
const tally = { lines: 1, line: 0, word: 0, widest: 0, wrapAt: Infinity, space: 0, before: 0 };

/** Whether a line can always end at white space between `before` and `after`: before a letter or digit, and not after
 *  what opens a bracket or a quotation, which UAX #14 keeps to what follows across spaces. */
const breaksBetween = (before: number, after: number): boolean =>
  letterLike(after) && (letterLike(before) || (before > 32 && before < 0x80 && before !== 0x28 && before !== 0x5b && before !== 0x7b));

const letterLike = (c: number): boolean =>
  (c >= 0x61 && c <= 0x7a) || (c >= 0x41 && c <= 0x5a) || (c >= 0x30 && c <= 0x39) || (c >= 0xc0 && c < LATIN) || (c >= 0x386 && c <= 0x481);

/** Set the word being read on the line, or on the next where it does not fit. */
function setWord(): void {
  const { word, wrapAt } = tally;
  if (word === 0) return;
  tally.word = 0;
  if (word > wrapAt) tally.lines += Math.ceil((2 * word) / wrapAt);
  if (tally.line > 0 && tally.line + word > wrapAt) {
    tally.lines++;
    tally.line = 0;
  }
  tally.line += word;
  if (tally.line > tally.widest) tally.widest = tally.line;
}

/** Add `text` to the tally; false where it holds something with no cheap bound. */
function addText(text: string, face: Advances, size: number, spacing: number, shaped: boolean): boolean {
  const { latin, rest } = face;
  const wraps = tally.wrapAt !== Infinity;
  const k = size * SHAPED;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (isBreak(c)) {
      setWord();
      tally.lines++;
      tally.line = 0;
      tally.space = 0;
      tally.before = 0;
      continue;
    }
    // A control character, a tab among them; a surrogate; what draws as a color emoji, at that glyph's own advance;
    // a script a shaper joins or reorders.
    if (c < 32 || c >= 0xd800 || (c >= 0x2300 && c < 0x2c00)) return false;
    if (shaped && c >= SHAPED_SCRIPTS && !(c >= CJK && c < CJK_END)) return false;
    let em = c < LATIN ? latin[c] : rest.get(c) ?? Number.NaN;
    if (em !== em) em = measure(face, c);
    const advance = em * k + spacing;
    if (c === 32 && wraps) {
      tally.space += advance;
      continue;
    }
    if (tally.space > 0) {
      if (breaksBetween(tally.before, c)) {
        setWord();
        tally.line += tally.space;
      } else {
        tally.word += tally.space;
      }
      tally.space = 0;
    }
    tally.before = c;
    tally.word += advance;
  }
  return true;
}

/** What of a text node {@link textLineBounds} reads. */
export type TextBoundsPose = Pick<TextPose, 'x' | 'y' | 'width' | 'height' | 'text' | 'runs' | 'style' | 'verticalAlign' | 'fit'>;

const plain = (s: Pick<TextStyle, 'textTransform' | 'fontVariantCaps' | 'script'> | undefined): boolean =>
  s === undefined || ((s.textTransform ?? 'none') === 'none' && s.fontVariantCaps !== 'small-caps' && s.script === undefined);

/**
 * A box holding every one of `pose`'s `textLineBoxes`, found without laying it
 * out, or `null` where only a layout can say. It is as near as a tenth wider
 * and half an em more, and for wrapped text as many lines taller as breaking
 * at those spaces alone costs. `scale` is as `textLineBoxes` takes it.
 */
export function textLineBounds(pose: TextBoundsPose, scale = 1): Rect | null {
  const s = pose.style;
  if (!plain(s)) return null;
  const size = resolveScreenLength(s?.fontSize ?? DEFAULT_TEXT_STYLE.fontSize, scale);
  const spacing = s?.letterSpacing === undefined ? 0 : resolveScreenLength(s.letterSpacing, scale);
  let pulled = Math.min(0, spacing) * pose.text.length;
  const shaped = registeredShaper() !== null;
  tally.lines = 1; tally.line = 0; tally.word = 0; tally.widest = 0; tally.space = 0; tally.before = 0;
  tally.wrapAt = s?.wrap === true ? Math.max(pose.width, 0) : Infinity;
  let tallest = size;
  let mixed = false;
  let units = pose.text.length;
  const runs = pose.runs;
  if (runs !== undefined && runs.length > 0) {
    units = 0;
    const face = { fontFamily: s?.fontFamily ?? DEFAULT_TEXT_STYLE.fontFamily, fontWeight: s?.fontWeight ?? DEFAULT_TEXT_STYLE.fontWeight, fontStyle: s?.fontStyle ?? DEFAULT_TEXT_STYLE.fontStyle };
    for (const run of runs) {
      if (!plain(run) || run.fontScale !== undefined) return null;
      const of = resolveRunFace(run as StyledRun, face);
      const own = run.fontSize === undefined ? size : resolveScreenLength(run.fontSize, scale);
      const gap = run.letterSpacing === undefined ? spacing : resolveScreenLength(run.letterSpacing, scale);
      pulled = Math.min(pulled, Math.min(0, gap) * pose.text.length);
      const advances = advancesOf(of.fontFamily, of.fontWeight, of.fontStyle);
      if (!addText(run.text, advances, own, Math.max(0, gap), shaped)) return null;
      mixed ||= advances.mixed;
      units += run.text.length;
      tallest = Math.max(tallest, own);
    }
    mixed ||= runs.length > 1;
  } else {
    const weight = s?.fontWeight;
    const face = advancesOf(
      s?.fontFamily ?? DEFAULT_TEXT_STYLE.fontFamily,
      weight === undefined ? 400 : typeof weight === 'number' ? weight : resolveRunFace(NO_RUN, { ...DEFAULT_TEXT_STYLE, fontWeight: weight }).fontWeight,
      s?.fontStyle ?? 'normal',
    );
    if (!addText(pose.text, face, size, Math.max(0, spacing), shaped)) return null;
    mixed = face.mixed;
  }
  setWord();
  // Set narrower than the margins here allow, or shrunk to fit, the text wraps to fewer, longer lines, though none past the box.
  if (tally.wrapAt !== Infinity) tally.widest = Math.max(tally.widest, tally.wrapAt);
  const lineHeight = tallest * ((s?.lineHeight ?? DEFAULT_TEXT_STYLE.lineHeight) + (mixed ? MIXED_EM : 0));
  return placed(pose, tally.widest + SHAPED_EM * tallest, Math.min(tally.lines, units + 1) * lineHeight, -pulled);
}

const NO_RUN: StyledRun = { text: '' };

/**
 * {@link textLineBounds} from the text's length alone, for ruling out most texts for the cost of a few multiplications
 * before it is asked: no character is read, so it is many times too large.
 */
export function roughLineBounds(pose: TextBoundsPose, scale = 1): Rect {
  const s = pose.style;
  let size = resolveScreenLength(s?.fontSize ?? DEFAULT_TEXT_STYLE.fontSize, scale);
  let spacing = s?.letterSpacing === undefined ? 0 : Math.abs(resolveScreenLength(s.letterSpacing, scale));
  let n = pose.text.length;
  let cased = s?.textTransform !== undefined;
  const base = size;
  if (pose.runs !== undefined) {
    let units = 0;
    for (const run of pose.runs) {
      units += run.text.length;
      const own = run.fontSize === undefined ? base * (run.fontScale ?? 1) : resolveScreenLength(run.fontSize, scale);
      size = Math.max(size, own);
      if (run.letterSpacing !== undefined) spacing = Math.max(spacing, Math.abs(resolveScreenLength(run.letterSpacing, scale)));
      cased ||= run.textTransform !== undefined;
    }
    n = Math.max(n, units);
  }
  // One character maps to at most three under a change of case.
  if (cased) n *= 3;
  const em = s?.tabSize === undefined ? ROUGH_EM + 2 : Math.max(ROUGH_EM + 2, s.tabSize);
  const width = (n * em + ROUGH_EXTRA_EM) * size + n * spacing * Math.max(1, s?.tabSize ?? 8);
  return placed(pose, pose.fit === 'shrink' ? Math.max(width, pose.width) : width, (n + 1) * size * ((s?.lineHeight ?? DEFAULT_TEXT_STYLE.lineHeight) + MIXED_EM), n * spacing);
}

/** A block at most `width` by `height`, set in `pose`'s box as its style aligns it. Tracking tighter than a glyph
 *  carries its line at most `pulled` either way. */
function placed(pose: TextBoundsPose, width: number, height: number, pulled: number): Rect {
  const W = pose.width, over = width - W;
  const align = pose.style?.align;
  let x0 = 0, x1 = width;
  if (align === 'right') {
    x0 = -over; x1 = W;
  } else if (align === 'center') {
    x0 = -over / 2; x1 = W + over / 2;
  } else if (align !== undefined && align !== 'left') {
    // Which edge depends on the direction the text reads in; a justified line fills the box.
    x0 = Math.min(0, -over); x1 = Math.max(width, W);
  }
  const v = pose.verticalAlign;
  const slack = pose.height - height;
  const y = v === 'center' ? slack / 2 : v === 'bottom' ? slack : 0;
  return { x: pose.x + x0 - pulled, y: pose.y + y, width: x1 - x0 + 2 * pulled, height };
}
