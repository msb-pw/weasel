/**
 * How the guide's chapters quote source: pymdownx snippets includes (`--8<-- "stoat/src/steps/…/Stoat.tsx:name"`)
 * and the `--8<-- [start:name]` / `[end:name]` markers that bound a section in the quoted file. Read the way
 * pymdownx 13 reads them (`pymdownx/snippets.py`), for `check:guide-snippets` and `guide-snippet-sections.mjs`.
 */
import { readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
/** The snippets `base_path` in `docs/guide/properdocs.yml`: include paths are relative to it. */
export const GUIDE = join(ROOT, 'docs/guide');

const INLINE = /^([ \t]*)(;*)(-+8<-+[ \t]+)("(?:\\"|[^"\n\r])+?"|'(?:\\'|[^'\n\r])+?')\r?$/;
const BLOCK = /^[ \t]*(;*)-+8<-+\r?$/;
const SECTION_MARK = /^(?<pre>.*?)(?<!;)(?!(?<=-)-)(?<escape>;*)-+8<-+[ \t]+\[[ \t]*(?<type>start|end)[ \t]*:[ \t]*(?<name>[a-z][-_0-9a-z]*)[ \t]*\]/i;
const RANGE = /^(.+?)((?::-?[0-9]*){1,2}(?:,[-0-9:]*)*)$/;
const SECTION = /^(.+?):([a-z][-_0-9a-z]*)$/i;

/** A spec's file path and what it selects: `ranges` (`:3:9`, as written), a `section` name, or neither. */
export function targetOf(spec) {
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
export function includesOf(markdown) {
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
export function sectionsOf(source) {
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
export function guideMarkdownFiles() {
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
export const commentless = (path) => path.endsWith('.json');
