/**
 * Every code quote in the guide names a section its source marks, so an edit above the quote cannot change what
 * the chapter shows.
 *
 * A chapter quotes source with a pymdownx snippets include, `--8<-- "stoat/src/steps/28-menus/Stoat.tsx:menu-hosts"`,
 * and the file marks the section with `// --8<-- [start:menu-hosts]` and `// --8<-- [end:menu-hosts]` (`{/* … *\/}`
 * between JSX children, `/* … *\/` in CSS). Fails on an include that names a line range (`Stoat.tsx:178:184`), one
 * whose file or section is missing, and a quoted section marked other than once. A section no chapter quotes is
 * left alone: a step starts as a copy of the one before, markers and all. A JSON file has no comments to mark a
 * section with, so a quote of one keeps its line range.
 */
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { cli } from './lib/help.mjs';
import { GUIDE, ROOT, commentless, guideMarkdownFiles, includesOf, sectionsOf } from './lib/guide-snippets.mjs';

/** What is wrong with each include in `docs`, given each quoted file's `{ real, text }` by include path, or null. */
export function problemsIn(docs, readSource) {
  const problems = [];
  let count = 0;
  for (const { file, text } of docs) {
    for (const inc of includesOf(text)) {
      count++;
      const where = `${file}:${inc.line + 1}: ${inc.spec}`;
      const source = readSource(inc.path);
      if (source === null) problems.push(`${where}: no such file`);
      else if (inc.ranges && !commentless(inc.path)) {
        problems.push(`${where}: quotes a line range; mark the lines as a section and quote it by name`);
      } else if (inc.section) {
        const marked = sectionsOf(source.text).get(inc.section);
        if (!marked) problems.push(`${where}: ${source.real} marks no section ${inc.section}`);
        else if (marked.starts.length !== 1 || marked.ends.length !== 1) {
          problems.push(`${where}: ${source.real} marks it with ${marked.starts.length} start(s) and ${marked.ends.length} end(s)`);
        } else if (marked.ends[0] < marked.starts[0]) problems.push(`${where}: ${source.real} ends it before it starts`);
      }
    }
  }
  return { problems, count };
}

function main() {
  cli(import.meta.url, {
    summary: 'Fails on a guide include that quotes a line range, or a section its file does not mark exactly once.',
  });
  const docs = guideMarkdownFiles().map((file) => ({ file: relative(ROOT, file), text: readFileSync(file, 'utf8') }));
  const readSource = (path) => {
    const full = join(GUIDE, path);
    if (!existsSync(full)) return null;
    const real = realpathSync(full);
    return { real: relative(ROOT, real), text: readFileSync(real, 'utf8') };
  };
  const { problems, count } = problemsIn(docs, readSource);
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error('\nA chapter quotes a section the source marks: `// --8<-- [start:name]` above the lines, `// --8<-- [end:name]`' +
      '\nbelow, and `--8<-- "path:name"` in the chapter. docs/guide/CHAPTER-BRIEF.md says how.');
    process.exit(1);
  }
  console.log(`${count} guide includes, each quoting a whole file or a section its source marks`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
