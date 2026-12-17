/**
 * A variable font with damaged variation tables: its named instances still load, and what they answer is finite.
 */
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { mutate, mutations, runs, tablesOf, timeoutFor } from '../pbt.fixture';
import { createOpenTypeParser } from './opentypeParser';

const read = (name: string): ArrayBuffer => {
  const buf = readFileSync(resolve(import.meta.dirname, '__fixtures__', name));
  return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
};
const FONTS = { 'variable.ttf': read('variable.ttf'), 'variable-no-hvar.ttf': read('variable-no-hvar.ttf') };
const CHARS = [...' AVTo.´Á\u1d1b/'].map((c) => c.codePointAt(0)!);
const VARIATION_TABLES = ['gvar', 'cvar', 'avar', 'HVAR', 'MVAR', 'VVAR', 'STAT'] as const;

describe('a named instance of a font with a damaged variation table', () => {
  it.each(VARIATION_TABLES)('loads, draws and spaces every glyph whatever bytes %s holds', async (tag) => {
    await fc.assert(fc.asyncProperty(
      fc.constantFrom(...Object.keys(FONTS) as (keyof typeof FONTS)[]), mutations(), async (file, edits) => {
        const table = tablesOf(FONTS[file]).find((t) => t.tag === tag);
        if (!table) return;
        const damage = edits.filter((e) => e.kind !== 'truncate');
        const bytes = mutate(FONTS[file], damage, table.offset, table.offset + table.length);
        const face = await createOpenTypeParser('WeaselFixture-BlackCondensed')(bytes);
        expect(Number.isFinite(face.ascender)).toBe(true);
        for (const cp of CHARS) {
          expect(face.advanceOf(cp)).toBeGreaterThanOrEqual(0);
          expect(cp === 0x20 || face.glyphD(cp)).toBeTruthy();
          for (const right of CHARS) expect(Number.isFinite(face.kernOf(cp, right))).toBe(true);
        }
      },
    ), runs(300));
  }, timeoutFor(300, 40));
});
