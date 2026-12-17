/**
 * A named instance of a variable font, held to the static font fontTools' `varLib.instancer` cuts at its coordinates.
 * `packages/font/scripts/gen-variable-fixture.py` writes both, so no expected value here comes from this package.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tablesOf } from '../pbt.fixture';
import { createOpenTypeParser } from './opentypeParser';
import type { OutlineFace } from './OutlineFace';
import { openInstance } from './variation/fontInstance';

const fixture = (name: string): ArrayBuffer => {
  const buf = readFileSync(resolve(import.meta.dirname, '__fixtures__', name));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
};

const COORDINATES = {
  Bold: { wght: 700, wdth: 100 },
  ThinNarrow: { wght: 100, wdth: 75 },
  BlackCondensed: { wght: 850, wdth: 80 },
  LightWide: { wght: 250, wdth: 117 },
};
const INSTANCES = ['Bold', 'ThinNarrow', 'BlackCondensed', 'LightWide'] as const;
const CHARS = [...' AVTo.´Á\u1d1b/'];

const instanced = (style: string): Promise<OutlineFace> => createOpenTypeParser()(fixture(`instance-${style}.ttf`));
const named = (style: string, file = 'variable.ttf'): Promise<OutlineFace> =>
  createOpenTypeParser(`WeaselFixture-${style}`)(fixture(file));

/** What `of` answers for each key, in whole font units. */
const units = (keys: readonly string[], of: (key: string) => number): Record<string, number> =>
  Object.fromEntries(keys.map((k) => [k, Math.round(of(k) * 1e6) / 1e3]));

const advancesOf = (face: OutlineFace) => units(CHARS, (c) => face.advanceOf(c.codePointAt(0)!)!);

const PAIRS = CHARS.flatMap((l) => CHARS.map((r) => l + r));
const kerningOf = (face: OutlineFace) =>
  units(PAIRS, (pair) => face.kernOf(pair.codePointAt(0)!, pair.codePointAt(pair.length - 1)!));

describe.each(INSTANCES)('the %s instance', (style) => {
  it('kerns each pair as the font cut at its coordinates does', async () => {
    const [face, cut, standard] = [await named(style), await instanced(style), await named('Regular')];
    expect(kerningOf(face)).toEqual(kerningOf(cut));
    // By glyph, by class, and a pair the default instance does not kern at all.
    for (const pair of ['AV', 'To', 'AT']) expect(kerningOf(face)[pair]).not.toBe(kerningOf(standard)[pair]);
  });

  it.each(['variable.ttf', 'variable-no-hvar.ttf'])('advances each glyph of %s as the cut font does', async (file) => {
    const [face, cut, standard] = [await named(style, file), await instanced(style), await named('Regular', file)];
    expect(advancesOf(face)).toEqual(advancesOf(cut));
    for (const c of ['A', ' ', 'Á']) expect(advancesOf(face)[c]).not.toBe(advancesOf(standard)[c]);
  });
});

const outlinesOf = (face: OutlineFace) => Object.fromEntries(CHARS.map((c) => [c, face.glyphD(c.codePointAt(0)!)]));

describe.each(INSTANCES)('the %s instance\'s glyphs', (style) => {
  it('are drawn as the cut font\'s are, composites included', async () => {
    const [face, cut, standard] = [await named(style), await instanced(style), await named('Regular')];
    expect(outlinesOf(face)).toEqual(outlinesOf(cut));
    for (const c of ['A', 'o', 'Á', '/']) expect(outlinesOf(face)[c]).not.toBe(outlinesOf(standard)[c]);
  });
});

/** A 16-bit field of a font's table. */
const field = (bytes: ArrayBuffer, tag: string, at: number): number =>
  new DataView(bytes).getInt16(tablesOf(bytes).find((t) => t.tag === tag)!.offset + at);

describe.each(INSTANCES)('the %s instance\'s line', (style) => {
  it('is as tall, and its rules, scripts and letters as high, as the cut font\'s', async () => {
    const [face, cut, standard] = [await named(style), await instanced(style), await named('Regular')];
    expect(face.ascender).toBe(cut.ascender);
    expect(face.faceMetrics).toEqual(cut.faceMetrics);
    expect(face.ascender).not.toBe(standard.ascender);
    expect(face.faceMetrics!.descent).not.toBe(standard.faceMetrics!.descent);
  });

  it('has the cut font\'s line gap', () => {
    const variable = fixture('variable.ttf');
    const { wght, wdth } = COORDINATES[style];
    const gap = openInstance(variable, { wght, wdth }).metrics.find((m) => m.name === 'sTypoLineGap')!;
    expect(gap.delta).not.toBe(0);
    expect(field(variable, 'OS/2', gap.at) + gap.delta).toBe(field(fixture(`instance-${style}.ttf`), 'OS/2', gap.at));
  });
});

/** The variable font with the bytes of table `tag` edited by `edit`. */
function damaged(tag: string, edit: (table: DataView) => void, file = 'variable.ttf'): ArrayBuffer {
  const bytes = fixture(file);
  const at = tablesOf(bytes).find((t) => t.tag === tag)!;
  edit(new DataView(bytes, at.offset, at.length));
  return bytes;
}

describe('an instance whose variation tables are damaged', () => {
  const bold = (bytes: ArrayBuffer) => createOpenTypeParser('WeaselFixture-Bold')(bytes);

  it('kerns as the default instance when GDEF\'s variation store lies past the table', async () => {
    const face = await bold(damaged('GDEF', (t) => t.setUint32(14, 0xffffff00)));
    expect(kerningOf(face)).toEqual(kerningOf(await named('Regular')));
  });

  it('sets its line as the default instance when MVAR\'s variation store lies past the table', async () => {
    const face = await bold(damaged('MVAR', (t) => t.setUint16(10, 0xfff0)));
    expect(face.faceMetrics).toEqual((await named('Regular')).faceMetrics);
  });

  it('draws and spaces as the default instance when gvar is cut short and HVAR is gone', async () => {
    const face = await bold(damaged('gvar', (t) => t.setUint32(16, 0xffffff00), 'variable-no-hvar.ttf'));
    const standard = await named('Regular');
    expect(outlinesOf(face)).toEqual(outlinesOf(standard));
    expect(advancesOf(face)).toEqual(advancesOf(standard));
  });

  it('spaces by gvar when HVAR cannot be read', async () => {
    const face = await bold(damaged('HVAR', (t) => t.setUint32(4, 0xffffff00)));
    expect(advancesOf(face)).toEqual(advancesOf(await named('Bold')));
  });

  it('loads, its axes unbent, when avar counts the wrong number of them', async () => {
    const face = await bold(damaged('avar', (t) => t.setUint16(6, 9)));
    expect(advancesOf(face).A).toBeGreaterThan(advancesOf(await named('Regular')).A!);
  });

  it('kerns as the default instance when the store states another number of axes', async () => {
    const face = await bold(damaged('GDEF', (t) => {
      const store = t.getUint32(14);
      t.setUint16(store + t.getUint32(store + 2), 3);
    }));
    expect(kerningOf(face)).toEqual(kerningOf(await named('Regular')));
  });
});
