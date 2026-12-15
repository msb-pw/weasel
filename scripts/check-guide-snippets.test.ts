import { describe, expect, it } from 'vitest';
import { problemsIn } from './check-guide-snippets.mjs';

const SOURCE = [
  'const a = 1;',
  '// --8<-- [start:setup]',
  'const b = 2;',
  '// --8<-- [end:setup]',
  '<div>',
  '  {/* --8<-- [start:body] */}',
  '  <Body />',
  '  {/* --8<-- [end:body] */}',
  '</div>',
].join('\n');

const problemsFor = (chapter: string, source = SOURCE) => {
  const files: Record<string, { real: string; text: string }> = {
    'stoat/a.tsx': { real: 'apps/a.tsx', text: source },
    'stoat/b.json': { real: 'apps/b.json', text: '{}' },
  };
  return problemsIn([{ file: 'ch.md', text: chapter }], (path: string) => files[path] ?? null).problems;
};

describe('check:guide-snippets', () => {
  it('passes sections the source marks, whole files, and a line range of JSON', () => {
    const chapter = ['--8<-- "stoat/a.tsx:setup"', '--8<-- "stoat/a.tsx:body"', '--8<-- "stoat/b.json:1:1"'].join('\n');
    expect(problemsFor(chapter)).toEqual([]);
  });

  it('fails a line range, a section the file lacks or marks twice, and a missing file', () => {
    const chapter = ['--8<-- "stoat/a.tsx:3:3"', '--8<-- "stoat/a.tsx:gone"', '--8<-- "stoat/c.ts"', '--8<-- "stoat/a.tsx:setup"'].join('\n');
    expect(problemsFor(chapter, `${SOURCE}\n// --8<-- [start:setup]`)).toEqual([
      'ch.md:1: stoat/a.tsx:3:3: quotes a line range; mark the lines as a section and quote it by name',
      'ch.md:2: stoat/a.tsx:gone: apps/a.tsx marks no section gone',
      'ch.md:3: stoat/c.ts: no such file',
      'ch.md:4: stoat/a.tsx:setup: apps/a.tsx marks it with 2 start(s) and 1 end(s)',
    ]);
  });

  it('leaves an escaped include alone', () => {
    expect(problemsFor(';--8<-- "stoat/a.tsx:3:3"')).toEqual([]);
  });
});
