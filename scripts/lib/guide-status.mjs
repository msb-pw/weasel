/**
 * Draws the guide's status page (docs/guide/content/status.md): one row per ontology section, saying how far it
 * has got on each of the three axes. The ontology gives the sections and their entries, a section's "Written up"
 * line gives its reference page, and the outline's chapter tables give the chapters that teach it, each drafted
 * unless its page still carries the "Not written yet" warning.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CONTENT = fileURLToPath(new URL('../../docs/guide/content/', import.meta.url));
export const STATUS_PAGE = join(CONTENT, 'status.md');

/** The anchor the site gives a heading: lowercased, punctuation dropped, spaces to hyphens. */
export const anchorOf = (heading) =>
  heading.replace(/\s*\{[^}]*\}\s*$/, '').toLowerCase().replace(/[^a-z0-9 -]/g, '').trim().replace(/ +/g, '-');

const read = (rel) => readFileSync(join(CONTENT, rel), 'utf8');

/** Every `### N.M` section of the ontology, with its part, entries, and reference page. */
function sectionsOf(ontology) {
  const sections = [];
  let part = null;
  let current = null;
  for (const line of ontology.split('\n')) {
    const p = line.match(/^## (\d+)\. (.+)$/);
    if (p) {
      part = { number: Number(p[1]), name: p[2].trim() };
      current = null;
      continue;
    }
    const s = line.match(/^### (\d+\.\d+) (.+)$/);
    if (s) {
      const heading = s[2].trim();
      const name = heading.replace(/\s*\{[^}]*\}\s*$/, '');
      current = {
        number: s[1],
        part,
        name: name.replace(/\s*\(`[^)]*\)$/, ''),
        anchor: anchorOf(`${s[1]} ${heading}`),
        react: /\{[^}]*\.react[^}]*\}\s*$/.test(heading),
        packages: [...(name.match(/\((`[^)]*)\)$/)?.[1].matchAll(/`([^`]+)`/g) ?? [])].map((m) => m[1]),
        entries: 0,
        page: null,
      };
      sections.push(current);
      continue;
    }
    if (!current || line.startsWith('## ')) continue;
    if (line.startsWith('- ')) current.entries++;
    const w = line.match(/^Written up: \[[^\]]*\]\(([^)]+)\)/);
    if (w) current.page = w[1];
  }
  return sections;
}

/** The chapters the outline's tables list, and the sections each teaches. */
function chaptersOf(outline) {
  const chapters = [];
  for (const line of outline.split('\n')) {
    const m = line.match(/^\| \[(\d+)\. ([^\]]+)\]\(([^)]+\.md)\) \|.*\|([^|]*)\|\s*$/);
    if (!m) continue;
    const file = m[3];
    chapters.push({
      number: Number(m[1]),
      title: m[2],
      file,
      drafted: existsSync(join(CONTENT, file)) && !read(file).includes('"Not written yet"'),
      sections: [...m[4].matchAll(/§(\d+\.\d+)/g)].map((x) => x[1]),
    });
  }
  return chapters;
}

/** What a written reference page says about itself: its length, packages, React mark, and open names. */
function pageFacts(rel) {
  const text = read(rel);
  const front = text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
  const gaps = text.split(/\n\s*\n/).find((para) => para.startsWith('Not yet covered'));
  return {
    lines: text.split('\n').length - (text.endsWith('\n') ? 1 : 0),
    packages: front.match(/^packages: \[([^\]]*)\]/m)?.[1].split(',').map((s) => s.trim()).filter(Boolean),
    react: /^react: true$/m.test(front),
    gaps: gaps ? new Set(gaps.match(/`[^`]+`/g) ?? []).size || 1 : 0,
  };
}

const pct = (n, of) => `${Math.round((100 * n) / of)}%`;

export function statusPage() {
  const sections = sectionsOf(read('ontology.md'));
  const chapters = chaptersOf(read('outline.md'));
  const teaching = new Map(sections.map((s) => [s.number, []]));
  for (const c of chapters) for (const n of c.sections) teaching.get(n)?.push(c);

  const facts = new Map(sections.filter((s) => s.page).map((s) => [s.number, pageFacts(s.page)]));
  const written = sections.filter((s) => s.page).length;
  const drafted = chapters.filter((c) => c.drafted).length;
  const taughtDrafted = sections.filter((s) => teaching.get(s.number).some((c) => c.drafted)).length;
  const untaught = sections.filter((s) => teaching.get(s.number).length === 0);
  const withGaps = [...facts.values()].filter((f) => f.gaps > 0).length;
  const refLines = [...facts.values()].reduce((sum, f) => sum + f.lines, 0);

  const parts = [];
  for (const s of sections) {
    if (parts.at(-1)?.part !== s.part) parts.push({ part: s.part, sections: [] });
    parts.at(-1).sections.push(s);
  }

  const out = [
    '<!-- Drawn by scripts/guide-status.mjs from the ontology, the outline, and the pages; edit those, not this. -->',
    '',
    '# Status',
    '',
    'How far each section of the [ontology](ontology.md) has got: its [reference](reference/index.md) page and the',
    "[guide](outline.md) chapters that cover it. Redrawn whenever a reference page is wired in",
    '(`node scripts/guide-wire-page.mjs`), and by `npm run guide:status -- --write`.',
    '',
    '| Axis | Done | Of | |',
    '|---|---:|---:|---:|',
    `| Reference pages written | ${written} | ${sections.length} | ${pct(written, sections.length)} |`,
    `| Guide chapters drafted | ${drafted} | ${chapters.length} | ${pct(drafted, chapters.length)} |`,
    `| Ontology sections covered by a drafted chapter | ${taughtDrafted} | ${sections.length} | ${pct(taughtDrafted, sections.length)} |`,
    '',
    `The written pages run to ${refLines.toLocaleString('en-US')} lines; ${withGaps} of them still list names under`,
    '"Not yet covered". ' +
      (untaught.length
        ? `No chapter covers ${new Intl.ListFormat('en-US').format(untaught.map((s) => `§${s.number}`))}.`
        : 'Every section is covered by some chapter.'),
    '',
    '## By part',
    '',
    '| Part | Sections | Written | Covered by a drafted chapter |',
    '|---|---:|---:|---:|',
    ...parts.map(({ part, sections: ss }) => {
      const w = ss.filter((s) => s.page).length;
      const t = ss.filter((s) => teaching.get(s.number).some((c) => c.drafted)).length;
      return `| [${part.number}. ${part.name}](#${anchorOf(`${part.number} ${part.name}`)}) | ${ss.length} | ${w} | ${t} |`;
    }),
    '',
    'In the tables below, **Entries** counts the top-level entries in the ontology section, **Lines** is the',
    "reference page's length, **Open** is how many names its \"Not yet covered\" paragraph still lists, and",
    '**Guide** names each chapter that covers the section, drafted (✓) or still an outline (○).',
  ];

  for (const { part, sections: ss } of parts) {
    out.push('', `## ${part.number}. ${part.name}`, '', '| Section | Entries | Reference | Lines | Open | Packages | Guide |',
      '|---|---:|---|---:|---:|---|---|');
    for (const s of ss) {
      const f = facts.get(s.number);
      const react = s.react || f?.react ? ' (React)' : '';
      const packages = (f?.packages?.length ? f.packages : s.packages).join(', ') || '—';
      const guide = teaching.get(s.number).map((c) => `[${c.number}](${c.file}) ${c.drafted ? '✓' : '○'}`).join(' · ') || '—';
      out.push(
        `| [§${s.number} ${s.name}](ontology.md#${s.anchor})${react} | ${s.entries} | ` +
          `${s.page ? `[written](${s.page})` : '—'} | ${f ? f.lines : ''} | ${f ? f.gaps || '' : ''} | ${packages} | ${guide} |`,
      );
    }
  }
  return `${out.join('\n')}\n`;
}
