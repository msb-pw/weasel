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
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { cli } from './lib/help.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** The snippets `base_path` in `docs/guide/properdocs.yml`: include paths are relative to it. */
const GUIDE = join(ROOT, 'docs/guide');

// The include and marker syntax, as pymdownx 13 reads it (`pymdownx/snippets.py`).
const INLINE = /^([ \t]*)(;*)(-+8<-+[ \t]+)("(?:\\"|[^"\n\r])+?"|'(?:\\'|[^'\n\r])+?')\r?$/;
const BLOCK = /^[ \t]*(;*)-+8<-+\r?$/;
const SECTION_MARK = /^(?<pre>.*?)(?<!;)(?!(?<=-)-)(?<escape>;*)-+8<-+[ \t]+\[[ \t]*(?<type>start|end)[ \t]*:[ \t]*(?<name>[a-z][-_0-9a-z]*)[ \t]*\]/i;
const RANGE = /^(.+?)((?::-?[0-9]*){1,2}(?:,[-0-9:]*)*)$/;
const SECTION = /^(.+?):([a-z][-_0-9a-z]*)$/i;

/** A spec's file path and what it selects: `ranges` (`:3:9`, as written), a `section` name, or neither. */
function targetOf(spec) {
  const range = RANGE.exec(spec);
  if (range) return { path: range[1], ranges: range[2], section: null };
  const section = SECTION.exec(spec);
  if (section) return { path: section[1], ranges: null, section: section[2] };
  return { path: spec, ranges: null, section: null };
}

/**
 * Every include in a markdown document, inline (`--8<-- "path"`) or in a block between bare `--8<--` lines,
 * as `{ line, spec, path, ranges, section }` with `line` 0-based. Escaped (`;--8<--`) and commented-out
 * (`;path`) ones are left out, as pymdownx leaves them.
 */
function includesOf(markdown) {
  const out = [];
  let block = false;
  markdown.split('\n').forEach((text, line) => {
    const bare = BLOCK.exec(text);
    if (bare) {
      if (!bare[1]) block = !block;
      return;
    }
    const inline = INLINE.exec(text);
    let spec = null;
    if (inline && !inline[2] && !block) spec = inline[4].slice(1, -1).trim();
    else if (block) spec = text.trim();
    if (!spec || spec.startsWith(';')) return;
    out.push({ line, spec, ...targetOf(spec) });
  });
  return out;
}

/** Each section a source file marks, by name: the 0-based lines of its start and end markers. */
function sectionsOf(source) {
  const out = new Map();
  source.split('\n').forEach((text, line) => {
    if (!text.includes('8<-')) return;
    const m = SECTION_MARK.exec(text);
    if (!m || m.groups.escape) return;
    const entry = out.get(m.groups.name) ?? { starts: [], ends: [] };
    entry[m.groups.type.toLowerCase() === 'start' ? 'starts' : 'ends'].push(line);
    out.set(m.groups.name, entry);
  });
  return out;
}

/** Every `.md` file under the guide's `content/`. */
function guideMarkdownFiles() {
  const out = [];
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      if (e.isDirectory()) walk(join(dir, e.name));
      else if (e.name.endsWith('.md')) out.push(join(dir, e.name));
    }
  };
  walk(join(GUIDE, 'content'));
  return out.sort();
}

/** A file format with no comments, so no section markers: a quote of one keeps its line range. */
const commentless = (path) => path.endsWith('.json');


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
