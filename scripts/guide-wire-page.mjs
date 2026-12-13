#!/usr/bin/env node
/**
 * Wires a written reference page into the guide: the "Written up" link under its ontology heading, its row in
 * reference/index.md, and its entry in the site's nav, each kept in section order; then points the links other
 * reference pages made to the section's ontology anchor at the page. A page already wired is left as it is, so
 * running this twice changes nothing.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cli } from './lib/help.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const GUIDE = join(ROOT, 'docs/guide');
const CONTENT = join(GUIDE, 'content');

const { positionals } = cli(import.meta.url, {
  summary: 'Wires reference pages into the ontology, the reference index, and the nav.',
  positionals: '<docs/guide/content/reference/NN-part/NN-slug.md>...',
});
if (positionals.length === 0) {
  console.error('guide-wire-page: name at least one page');
  process.exit(2);
}

/** `3.12` as `[3, 12]`, for ordering. */
const orderOf = (number) => number.split('.').map(Number);
const before = (a, b) => orderOf(a)[0] - orderOf(b)[0] || orderOf(a)[1] - orderOf(b)[1];

function edit(path, change) {
  const old = readFileSync(path, 'utf8');
  const next = change(old);
  if (next !== old) writeFileSync(path, next);
  return next !== old;
}

/** Put `line` into `lines` before the first line of the run matching `pattern` whose section comes after `number`. */
function insertInOrder(lines, pattern, number, line, from = 0) {
  let last = -1;
  for (let i = from; i < lines.length; i++) {
    const m = lines[i].match(pattern);
    if (!m) {
      if (last >= 0) break;
      continue;
    }
    if (before(m[1], number) > 0) return lines.splice(i, 0, line);
    last = i;
  }
  if (last < 0) throw new Error(`no line matching ${pattern} to place ${number} beside`);
  lines.splice(last + 1, 0, line);
}

/** The anchor the site gives an ontology heading: lowercased, punctuation dropped, spaces to hyphens. */
const anchorOf = (heading) => heading.replace(/\s*\{[^}]*\}\s*$/, '').toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/ +/g, '-');

const referencePages = () => readdirSync(join(CONTENT, 'reference'), { recursive: true })
  .filter((f) => f.endsWith('.md')).map((f) => join(CONTENT, 'reference', f));

for (const arg of positionals) {
  const page = relative(CONTENT, resolve(arg));
  const title = readFileSync(join(CONTENT, page), 'utf8').match(/^# (\d+\.\d+) (.+)$/m);
  if (!page.startsWith('reference/') || !title) throw new Error(`${arg}: not a reference page titled "# N.M Title"`);
  const [, number, name] = title;
  const changed = [];

  let partName;
  let anchor;
  const wired = edit(join(CONTENT, 'ontology.md'), (text) => {
    const lines = text.split('\n');
    const at = lines.findIndex((l) => l.startsWith(`### ${number} `));
    if (at < 0) throw new Error(`${arg}: the ontology has no section ${number}`);
    anchor = anchorOf(lines[at].slice(4));
    partName = lines.find((l) => l.startsWith(`## ${orderOf(number)[0]}. `))?.replace(/^## \d+\. /, '');
    if (lines[at + 2]?.startsWith('Written up:')) return text;
    lines.splice(at + 1, 0, '', `Written up: [${name}](${page}).`);
    return lines.join('\n');
  });
  if (wired) changed.push('ontology.md');

  const row = `| §${number} | [${name}](${page.replace(/^reference\//, '')}) |`;
  const listed = edit(join(CONTENT, 'reference/index.md'), (text) => {
    if (text.includes(`| §${number} |`)) return text;
    const lines = text.split('\n');
    insertInOrder(lines, /^\| §(\d+\.\d+) \|/, number, row);
    return lines.join('\n');
  });
  if (listed) changed.push('reference/index.md');

  const inNav = edit(join(GUIDE, 'properdocs.yml'), (text) => {
    if (text.includes(`: ${page}\n`)) return text;
    const lines = text.split('\n');
    const part = orderOf(number)[0];
    // The reference's parts come after its heading; a chapter's entry above it starts "3. " too.
    const reference = lines.findIndex((l) => l === '  - Reference:');
    let head = lines.findIndex((l, i) => i > reference && l.startsWith(`      - "${part}. `) && l.endsWith('":'));
    if (head < 0) {
      // The part has no page yet: add its heading among the reference's parts, in order.
      head = lines.findIndex((l, i) => i > reference && Number(l.match(/^ {6}- "(\d+)\. .*":$/)?.[1]) > part);
      if (head < 0) head = lines.findIndex((l, i) => i > reference + 1 && !l.startsWith('      '));
      lines.splice(head, 0, `      - "${part}. ${partName}":`, `          - "${number} ${name}": ${page}`);
      return lines.join('\n');
    }
    insertInOrder(lines, /^ {10}- "(\d+\.\d+) /, number, `          - "${number} ${name}": ${page}`, head + 1);
    return lines.join('\n');
  });
  if (inNav) changed.push('properdocs.yml');

  let repointed = 0;
  for (const other of referencePages()) {
    if (other === join(CONTENT, page)) continue;
    const to = relative(dirname(other), join(CONTENT, page));
    if (edit(other, (text) => text.replaceAll(`ontology.md#${anchor})`, '\u0000').replace(/\((?:\.\.\/)*\u0000/g, `(${to})`))) repointed++;
  }
  if (repointed > 0) changed.push(`${repointed} page(s) that linked its ontology anchor`);

  console.log(`§${number} ${name}: ${changed.length > 0 ? `wired into ${changed.join(', ')}` : 'already wired'}`);
}
