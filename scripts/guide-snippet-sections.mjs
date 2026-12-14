/**
 * Turns each guide include that quotes a line range (`Stoat.tsx:182:188`) into one that quotes a named section
 * (`Stoat.tsx:context-menu-host`): it marks the quoted lines in the source with `--8<-- [start:name]` and
 * `[end:name]` comments, named for the first thing the lines declare, and rewrites the include.
 *
 * It writes nothing unless every quote renders byte-identical before and after, as pymdownx itself extracts them
 * (run under the guide's Python, `--python`), and every `.ts`/`.tsx` file it marks transpiles to the same
 * JavaScript, comments aside. A marker goes in as `//`, as `{/* … *\/}` between JSX children, and as `/* … *\/`
 * in CSS. A file with no comments (JSON) keeps its line range.
 */
import { readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { cli } from './lib/help.mjs';
import { GUIDE, ROOT, commentless, guideMarkdownFiles, includesOf, sectionsOf } from './lib/guide-snippets.mjs';

const ts = createRequire(join(ROOT, 'package.json'))('typescript');

/** Each spec's quote, as pymdownx renders it from `base`, or `{ error }`. */
function quotesFor(python, specs) {
  const code = [
    'import json, sys, markdown',
    'req = json.load(sys.stdin)',
    "md = markdown.Markdown(extensions=['pymdownx.snippets'], extension_configs={'pymdownx.snippets': "
      + "{'base_path': [req['base']], 'check_paths': True}})",
    "pre = md.preprocessors['snippet']",
    'out = []',
    "for spec in req['specs']:",
    '    try: out.append(chr(10).join(pre.run([\'--8<-- "\' + spec + \'"\'])))',
    "    except Exception as e: out.append({'error': str(e)})",
    'print(json.dumps(out))',
  ].join('\n');
  const run = spawnSync(python, ['-I', '-c', code], { input: JSON.stringify({ base: GUIDE, specs }), encoding: 'utf8' });
  if (run.status !== 0) throw new Error(`${python} failed: ${run.stderr}`);
  return JSON.parse(run.stdout);
}

/** Names chosen by hand where the first thing a range declares does not say what the chapter quotes it for. */
const NAMED = {
  'stoat/src/steps/04-paint/Stoat.tsx:47:48': 'register-painter',
  'stoat/src/steps/06-ops/Stoat.tsx:107:128': 'edit-bar',
  'stoat/src/steps/06-ops/edits.ts:2:2': 'ops-import',
  'stoat/src/steps/07-history/Stoat.tsx:78:80': 'history-limit',
  'stoat/src/steps/08-selection/Stoat.tsx:104:105': 'use-selection',
  'stoat/src/steps/10-deps/Stoat.tsx:117:120': 'paint-color-dep',
  'stoat/src/steps/10-deps/paint.ts:41:50': 'paint-run',
  'stoat/src/steps/10-deps/paint.ts:1:16': 'declare-dep',
  'stoat/src/steps/11-save/Stoat.tsx:190:201': 'grid-select',
  'stoat/src/steps/11-save/Stoat.tsx:93:93': 'doc-grid',
  'stoat/src/steps/11-save/Stoat.tsx:117:120': 'grid-spacing',
  'stoat/src/steps/11-save/Stoat.tsx:111:116': 'history-adapter',
  'stoat/src/steps/12-gestures/GestureLog.tsx:39:58': 'watch-gestures',
  'stoat/src/steps/12-gestures/GestureLog.tsx:23:33': 'read-route',
  'stoat/src/steps/12-gestures/GestureLog.tsx:59:78': 'route-input',
  'stoat/src/steps/15-keys/ActionButton.tsx:37:48': 'shortcut',
  'stoat/src/steps/19-snapping/Stoat.tsx:248:248': 'snap-prop',
  'stoat/src/steps/19-snapping/Stoat.tsx:135:142': 'canvas-features',
  'stoat/src/steps/19-snapping/connect.ts:106:107': 'drag-binding',
  'stoat/src/steps/20-schemas/prefs.ts:6:32': 'prefs-schema',
  'stoat/src/steps/20-schemas/Stoat.tsx:133:135': 'grid-spacing',
  'stoat/src/steps/20-schemas/Stoat.tsx:136:148': 'read-prefs',
  'stoat/src/steps/20-schemas/BoxInsert.tsx:20:25': 'new-box-data',
  'stoat/src/steps/21-surfaces/BoxInsert.tsx:19:30': 'insert-params',
  'stoat/src/steps/25-followers/document.ts:76:88': 'create-scene',
  'stoat/src/steps/28-menus/menus.ts:9:18': 'shared-runs',
  'stoat/src/steps/28-menus/Stoat.tsx:178:184': 'menu-hosts',
  'stoat/src/steps/28-menus/menus.ts:44:80': 'menu-bar-schema',
  'stoat/src/steps/28-menus/CommandDialogs.tsx:19:31': 'palette-and-sheet',
  'stoat/src/steps/29-modes/Modes.tsx:55:62': 'mode-machine',
  'stoat/src/steps/29-modes/Modes.tsx:64:68': 'mode-keys',
  'stoat/src/steps/29-modes/Modes.tsx:87:129': 'mode-bar',
  'stoat/src/steps/30-kit/ActionButton.tsx:33:40': 'action-state',
  'stoat/src/steps/30-kit/Stoat.tsx:165:176': 'toolbars',
  'stoat/src/steps/31-themes/Preferences.tsx:20:22': 'reset-button',
  'stoat/src/steps/31-themes/Stoat.tsx:85:104': 'themed-stoat',
  'stoat/src/steps/31-themes/connect.ts:49:53': 'cursors',
  'stoat/src/steps/32-editor/Stoat.tsx:96:129': 'themed-stoat',
  'stoat/src/steps/32-editor/menus.ts:48:81': 'menu-titles',
  'stoat/src/steps/32-editor/prefs.ts:57:72': 'prefs-store',
  'stoat/src/steps/32-editor/Stoat.tsx:146:158': 'page-view',
  'stoat/src/steps/33-routing-lab/BoxHandles.tsx:35:57': 'handle-drag',
  'stoat/src/steps/34-lab-pages/RoutingLab.browser.test.tsx:139:157': 'presentation-states',
  'stoat/src/steps/34-lab-pages/RoutingLab.tsx:20:21': 'suppress-fps',
  'stoat/src/steps/34-lab-pages/RoutingLab.tsx:33:34': 'loupe-lite',
  'stoat/src/steps/35-forge/Inspector.stories.tsx:64:102': 'stories',
  'stoat/src/steps/36-large/Stoat.tsx:279:280': 'layers-and-readout',
  'stoat/src/steps/36-large/drawBox.ts:93:100': 'bounds',
  'stoat/src/steps/36-large/drawBox.ts:101:117': 'ladder',
  'stoat/src/steps/36-large/large.ts:92:95': 'add-group',
  'stoat/src/steps/36-large/prefs.ts:48:60': 'large-prefs',
  'stoat/src/steps/36-large/commands.ts:46:51': 'open-large',
  'stoat/src/steps/37-views/Views.tsx:18:33': 'view-starts',
  'stoat/src/steps/38-sessions/Sessions.tsx:49:81': 'panes',
  'stoat/src/steps/40-export/Stoat.tsx:235:236': 'register-exports',
  'stoat/src/steps/40-export/menus.ts:56:66': 'file-menu',
  'stoat/src/steps/41-motion/panel.ts:27:33': 'toggle-panel',
  'stoat/src/steps/41-motion/panel.ts:23:26': 'panel-ref',
  'stoat/src/steps/41-motion/Motion.tsx:59:108': 'motion-bars',
  'stoat/src/steps/43-rig/walker.ts:23:37': 'joints',
  'stoat/src/steps/44-sound/engine.ts:43:53': 'toggle-engine',
  'stoat/src/steps/44-sound/pattern.ts:46:60': 'toggle-pattern',
  'stoat/src/steps/45-3d/Room.tsx:57:65': 'camera-world',
  'stoat/src/steps/45-3d/roomScene.ts:62:68': 'camera-home',
  'stoat/src/steps/46-chart/preset.ts:17:19': 'text-preset',
  'stoat/src/steps/46-chart/commands.ts:70:73': 'add-chart-command',
  'stoat/src/steps/47-diagram/document.ts:50:52': 'opening-box',
  'stoat/src/steps/47-diagram/document.ts:111:113': 'diagram-registry',
  'stoat/src/steps/47-diagram/BoxInsert.tsx:32:39': 'new-box-data',
  'stoat/src/steps/47-diagram/autoLayout.ts:11:50': 'auto-layout',
  'stoat/src/steps/47-diagram/commands.ts:75:83': 'auto-layout-command',
  'stoat/src/steps/48-feature/Feature.tsx:24:29': 'composer-and-player',
  'stoat/src/steps/48-feature/authoring.ts:31:35': 'box-kind',
  'stoat/src/steps/50-replay/Replay.tsx:31:32': 'debug-overlay',
  'stoat/src/steps/50-replay/recording.ts:49:61': 'record',
  'draw/src/fileCommands.ts:61:75': 'new-command',
  'draw/src/menus.ts:5:17': 'selection-menu',
  'chart/src/ChartWorkspace.tsx:42:59': 'delete-and-text',
};

const KEYWORDS =new Set(['if', 'for', 'while', 'switch', 'return', 'function', 'catch', 'typeof', 'new', 'await']);

/** `useStoatTools` → `use-stoat-tools`, `CONTEXT_MENUS` → `context-menus`, `.stoat-bar` → `stoat-bar`. */
export const kebabOf = (name) => name
  .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
  .replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
  .replace(/[^A-Za-z0-9]+/g, '-')
  .toLowerCase()
  .replace(/^[^a-z]+|-+$/g, '');

/** A line with its comment dropped, so prose ("let go over a box") is not read as code. */
const codeOf = (line) => (/^\s*(\/\/|\/?\*|\{\/\*)/.test(line) ? '' : line.replace(/\s\/\/\s.*$/, ''));

/** Names for a run of quoted lines, best first: what it declares, the components it renders, its keys, its calls. */
export function namesFor(quoted) {
  const lines = quoted.map(codeOf);
  const kinds = [
    /\b(?:function\*?|const|let|var|class|interface|type|enum)\s+([A-Za-z_$][\w$]*)/g,
    /<([A-Z][\w.]*)/g,
    /^\s*([.#]?[A-Za-z][\w-]*)[^{;]*\{\s*$/g,
    /^\s*['"]?([A-Za-z_$][\w$.-]*)['"]?\s*:/g,
    /\b([A-Za-z_$][\w$]*)\s*\(/g,
  ];
  const out = [];
  for (const re of kinds) {
    for (const line of lines) {
      for (const m of line.matchAll(re)) {
        if (KEYWORDS.has(m[1])) continue;
        const name = kebabOf(m[1]);
        if (name && !out.includes(name)) out.push(name);
      }
    }
  }
  return out.length ? out : ['quote'];
}

/** Whether `offset` in a TSX file falls between a JSX element's children, where `//` would be text. */
function inJsxChildren(sf, offset) {
  let inside = false;
  const visit = (node) => {
    if (offset <= node.getStart(sf) || offset >= node.end) return;
    if (ts.isJsxElement(node)) inside = offset >= node.openingElement.end && offset <= node.closingElement.getStart(sf);
    else if (ts.isJsxFragment(node)) inside = offset >= node.openingFragment.end && offset <= node.closingFragment.getStart(sf);
    else if (!ts.isJsxText(node)) inside = false;
    ts.forEachChild(node, visit);
  };
  ts.forEachChild(sf, visit);
  return inside;
}

/** A file's text compiled to JavaScript with its comments dropped, to compare what two versions do. */
function behaviorOf(path, text) {
  return ts.transpileModule(text, {
    fileName: path,
    compilerOptions: { removeComments: true, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
  }).outputText;
}

/** `text` with a start and end marker around each `{ name, start, end }` (1-based, inclusive lines). */
export function markedText(path, text, sections) {
  const lines = text.split('\n');
  const sf = path.endsWith('.tsx') ? ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX) : null;
  const lineStarts = [0];
  for (const line of lines) lineStarts.push(lineStarts.at(-1) + line.length + 1);
  const markerAt = (gap, type, name, indentOf) => {
    const indent = /^[ \t]*/.exec(lines[indentOf] ?? '')[0];
    const body = `--8<-- [${type}:${name}]`;
    if (path.endsWith('.css')) return `${indent}/* ${body} */`;
    if (sf && inJsxChildren(sf, Math.min(lineStarts[gap], text.length))) return `${indent}{/* ${body} */}`;
    return `${indent}// ${body}`;
  };
  // At each gap between lines, the sections ending there close (inner first) before those starting open (outer first).
  const gaps = Array.from({ length: lines.length + 1 }, () => []);
  for (const s of [...sections].sort((a, b) => b.start - a.start || a.end - b.end)) {
    gaps[s.end].push(markerAt(s.end, 'end', s.name, s.end - 1));
  }
  for (const s of [...sections].sort((a, b) => a.start - b.start || b.end - a.end)) {
    gaps[s.start - 1].push(markerAt(s.start - 1, 'start', s.name, s.start - 1));
  }
  const out = [];
  lines.forEach((line, i) => out.push(...gaps[i], line));
  out.push(...gaps[lines.length]);
  return out.join('\n');
}

function main() {
  const { values } = cli(import.meta.url, {
    summary: 'Marks each line range a guide chapter quotes as a named section in its source, and quotes the section instead.',
    options: {
      python: { type: 'string', placeholder: '<path>', default: join(GUIDE, '.venv/bin/python'), description: 'a Python with pymdown-extensions, to render each quote' },
      'dry-run': { type: 'boolean', short: 'n', description: 'verify and report, writing nothing' },
    },
  });

  const docs = guideMarkdownFiles().map((file) => ({ file, text: readFileSync(file, 'utf8') }));
  const ranged = docs.flatMap((doc) => includesOf(doc.text).filter((inc) => inc.ranges).map((inc) => ({ ...inc, doc })));
  const kept = ranged.filter((inc) => commentless(inc.path));
  const todo = ranged.filter((inc) => !commentless(inc.path));
  for (const inc of todo) {
    if (!/^:\d+:\d+$/.test(inc.ranges)) throw new Error(`${inc.spec}: only a single :start:end range converts`);
  }
  const before = quotesFor(values.python, todo.map((inc) => inc.spec));
  before.forEach((q, i) => { if (q.error) throw new Error(`${todo[i].spec}: ${q.error}`); });

  // One section per distinct range of a file, however many chapters quote it.
  const files = new Map();
  for (const inc of todo) {
    const real = realpathSync(join(GUIDE, inc.path));
    const [start, end] = inc.ranges.slice(1).split(':').map(Number);
    const entry = files.get(real) ?? { text: readFileSync(real, 'utf8'), ranges: new Map() };
    const key = `${start}:${end}`;
    if (!entry.ranges.has(key)) entry.ranges.set(key, { start, end, chosen: NAMED[inc.spec] });
    inc.section = entry.ranges.get(key);
    files.set(real, entry);
  }
  let sectionCount = 0;
  const written = new Map();
  for (const [real, entry] of files) {
    const lines = entry.text.split('\n');
    const taken = new Set(sectionsOf(entry.text).keys());
    const sections = [...entry.ranges.values()].sort((a, b) => a.start - b.start || b.end - a.end);
    for (const s of sections) {
      if (!s.chosen) continue;
      if (taken.has(s.chosen)) throw new Error(`${real}: section ${s.chosen} is already marked`);
      taken.add(s.chosen);
    }
    for (const s of sections) {
      if (s.chosen) {
        s.name = s.chosen;
        sectionCount++;
        continue;
      }
      const names = namesFor(lines.slice(s.start - 1, s.end));
      let name = names.find((n) => !taken.has(n));
      for (let i = 2; !name; i++) if (!taken.has(`${names[0]}-${i}`)) name = `${names[0]}-${i}`;
      taken.add(name);
      s.name = name;
      sectionCount++;
    }
    const text = markedText(real, entry.text, sections);
    if (/\.(m?js|tsx?)$/.test(real) && behaviorOf(real, text) !== behaviorOf(real, entry.text)) {
      throw new Error(`${real}: the markers change what the file compiles to`);
    }
    written.set(real, text);
  }

  const originals = new Map([...written.keys()].map((real) => [real, files.get(real).text]));
  const restore = () => { for (const [real, text] of originals) writeFileSync(real, text); };
  for (const [real, text] of written) writeFileSync(real, text);
  let after;
  try {
    after = quotesFor(values.python, todo.map((inc) => `${inc.path}:${inc.section.name}`));
  } catch (e) {
    restore();
    throw e;
  }
  const differ = todo.filter((inc, i) => after[i].error || after[i] !== before[i]);
  if (differ.length || values['dry-run']) {
    restore();
    if (values['dry-run']) for (const inc of todo) console.log(`${inc.spec} → ${inc.section.name}`);
    if (differ.length) {
      console.error(differ.map((inc) => `${inc.spec} → :${inc.section.name} renders differently`).join('\n'));
      process.exit(1);
    }
  } else {
    for (const doc of docs) {
      const lines = doc.text.split('\n');
      for (const inc of todo.filter((t) => t.doc === doc)) {
        lines[inc.line] = lines[inc.line].replace(`"${inc.spec}"`, `"${inc.path}:${inc.section.name}"`);
      }
      const text = lines.join('\n');
      if (text !== doc.text) writeFileSync(doc.file, text);
    }
  }
  console.log(`${todo.length} includes converted, ${todo.length} quotes verified identical, ${sectionCount} sections added in ${files.size} files`);
  for (const inc of kept) console.log(`kept as a line range (no comments in the format): ${inc.spec}`);
}

main();
