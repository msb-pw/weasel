#!/usr/bin/env node
/**
 * Counts the guide's inline code spans that hold no link, page by page, and lists the commonest texts among them.
 * docs/guide/hooks/source_links.py links every name in a span that code defines; this measures what it left, from
 * the pages `dev:guide` is serving.
 */
import { cli } from './lib/help.mjs';

const { values } = cli(import.meta.url, {
  summary: "Counts the guide's inline code spans that hold no link, from the site dev:guide is serving.",
  options: {
    site: { type: 'string', placeholder: '<url>', default: 'http://localhost:33457', description: 'where the site is served' },
    top: { type: 'string', placeholder: '<n>', default: '40', description: 'how many of the commonest texts to list' },
    pages: { type: 'string', placeholder: '<n>', default: '25', description: 'how many pages to list, most unlinked first' },
    page: { type: 'string', placeholder: '<path>', description: 'one page (26-text), with every unlinked text on it' },
    json: { type: 'boolean', description: 'print the whole count as JSON' },
  },
});
const opts = {
  site: values.site.replace(/\/$/, ''),
  top: Number(values.top),
  pages: Number(values.pages),
  page: values.page === undefined ? null : values.page.replace(/^\/|\/$/g, ''),
  json: values.json === true,
};

// Text no weasel source defines: the language's literals and primitive types, numbers, and the platform's own names.
const NOT_WEASEL = new RegExp(
  `^(?:null|undefined|true|false|NaN|-?Infinity|void|never|unknown|any|string|number|boolean|object|symbol|bigint|this|` +
    `-?[\\d.]+[a-z%]*|\\[\\]|\\{\\}|''|""|(?:Range|Type|Syntax)?Error|Map|Set|Promise|Blob|File|Date|Math|JSON|` +
    `console(?:\\.\\w+)?|window(?:\\.\\w+)?|document(?:\\.\\w+)?|localStorage|(?:Float|Uint|Int)\\d+(?:Clamped)?Array|` +
    `OffscreenCanvas|ImageBitmap|ImageData|HTMLElement|<[a-z][a-zA-Z0-9]*>)$`,
);

const ENTITIES = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&#39;': "'" };
const plain = (html) => html.replace(/<[^>]+>/g, '').replace(/&(?:lt|gt|amp|quot|#39);/g, (e) => ENTITIES[e]);

/** A page's inline code spans, outside fences, as `{ text, linked }`: linked when a link holds it or it holds one. */
function spansIn(html) {
  const article = html.match(/<article[^>]*>([\s\S]*?)<\/article>/)?.[1] ?? '';
  const parts = article.split(/(<[^>]+>)/);
  const spans = [];
  let anchors = 0;
  let fences = 0;
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (/^<a[\s>]/.test(part)) anchors++;
    else if (part === '</a>') anchors--;
    else if (part.startsWith('<pre')) fences++;
    else if (part === '</pre>') fences--;
    else if (/^<code[\s>]/.test(part) && !fences) {
      const end = parts.indexOf('</code>', i);
      const inner = parts.slice(i + 1, end).join('');
      spans.push({ text: plain(inner), linked: anchors > 0 || /<a[\s>]/.test(inner) });
      i = end;
    }
  }
  return spans;
}

const sitemap = await fetch(`${opts.site}/sitemap.xml`).then((r) => r.text());
const paths = [...sitemap.matchAll(/<loc>[^<]*?\/\/[^/<]+\/([^<]*)<\/loc>/g)].map((m) => m[1].replace(/\/$/, ''));
const wanted = opts.page === null ? paths : paths.filter((p) => p === opts.page);
if (!wanted.length) {
  console.error(`no page ${opts.page} in ${opts.site}/sitemap.xml`);
  process.exit(1);
}

const pages = [];
const texts = new Map();
for (const path of wanted) {
  const spans = spansIn(await fetch(`${opts.site}/${path}${path ? '/' : ''}`).then((r) => r.text()));
  const unlinked = spans.filter((s) => !s.linked).map((s) => s.text);
  for (const text of unlinked) texts.set(text, (texts.get(text) ?? 0) + 1);
  pages.push({ path: path || '(home)', spans: spans.length, unlinked: unlinked.length });
}
const spans = pages.reduce((sum, p) => sum + p.spans, 0);
const unlinked = pages.reduce((sum, p) => sum + p.unlinked, 0);
const common = [...texts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
const foreign = common.filter(([text]) => NOT_WEASEL.test(text)).reduce((sum, [, count]) => sum + count, 0);

if (opts.json) {
  console.log(JSON.stringify({ spans, unlinked, foreign, distinct: texts.size, pages, texts: Object.fromEntries(common) }));
  process.exit(0);
}

const share = (part, whole) => `${((100 * part) / Math.max(whole, 1)).toFixed(1).padStart(5)}%`;
console.log(`${wanted.length} pages, ${spans} code spans, ${unlinked} with no link (${share(unlinked, spans).trim()}), ${texts.size} distinct texts`);
console.log(`${foreign} of those are literals and platform names (null, 0, RangeError), which no weasel source defines; ${unlinked - foreign} are the rest`);
const rows = [...pages].sort((a, b) => b.unlinked - a.unlinked).slice(0, opts.page === null ? opts.pages : 1);
if (rows.length) console.log('\nunlinked  spans  share   page');
for (const p of rows) {
  console.log(`${String(p.unlinked).padStart(8)}  ${String(p.spans).padStart(5)}  ${share(p.unlinked, p.spans)}  ${p.path}`);
}
const named = common.filter(([text]) => !NOT_WEASEL.test(text));
const listed = opts.page === null ? named.slice(0, opts.top) : named;
if (listed.length) console.log('\n   count  text (literals and platform names left out)');
for (const [text, count] of listed) console.log(`${String(count).padStart(8)}  ${text}`);
