// Where a code name's link opens. hooks/source_links.py writes each link to GitHub and, for a name the published API
// reference has a page for, says which page. This adds a switch to the header, under a link icon, that sends links to
// the API reference instead (a name with no page there keeps going to GitHub). Under dev:guide the page also says
// where the checkout is, and the switch offers the editors on this machine.
(() => {
  const KEY = 'weasel-guide:source';
  const EDITORS = {
    vscode: ['VS Code', (file, line) => `vscode://file${file}:${line}`],
    cursor: ['Cursor', (file, line) => `cursor://file${file}:${line}`],
    webstorm: ['WebStorm', (file, line) => `webstorm://open?file=${encodeURIComponent(file)}&line=${line}`],
    zed: ['Zed', (file, line) => `zed://file${file}:${line}`],
  };
  const links = [...document.querySelectorAll('a.guide-src')];
  for (const a of links) a.dataset.github = a.href;

  // A link names its file and line in its GitHub address; `data-line` is the working tree's line where that differs.
  const SOURCE = /\/blob\/[0-9a-f]+\/([^#]+)(?:#L(\d+))?$/;

  function open(where) {
    const editor = EDITORS[where]?.[1];
    for (const a of links) {
      const at = editor && SOURCE.exec(a.dataset.github);
      const local = Boolean(at);
      const page = where === 'api' && a.dataset.api;
      if (local) a.href = editor(`${root}/${at[1]}`, a.dataset.line ?? at[2] ?? 1);
      else a.href = page ? `${api}#pkg/${page}` : a.dataset.github;
      // GitHub and the reference open beside the page; an editor's scheme leaves the page where it is.
      if (local) a.removeAttribute('target');
      else a.target = '_blank';
    }
  }

  /** The theme's own link glyph (Material Design Icons, `link`), which stands for the switch in place of a word. */
  function linkIcon() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(NS, 'path');
    path.setAttribute(
      'd',
      'M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7a5 5 0 0 0-5 5 5 5 0 0 0 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1M8 13h8v-2H8zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4a5 5 0 0 0 5-5 5 5 0 0 0-5-5',
    );
    svg.append(path);
    return svg;
  }

  const root = document.querySelector('meta[name="guide-source-root"]')?.content;
  const api = document.querySelector('meta[name="guide-api-reference"]')?.content;
  if (!root && !api) return open('github');

  let saved = 'github';
  try {
    saved = localStorage.getItem(KEY) ?? saved;
  } catch {}
  const label = document.createElement('label');
  label.className = 'guide-source';
  label.title = 'Where code links open';
  label.append(linkIcon());
  const select = document.createElement('select');
  select.setAttribute('aria-label', label.title);
  select.add(new Option('GitHub', 'github'));
  if (api) select.add(new Option('API reference', 'api'));
  if (root) for (const [id, [name]] of Object.entries(EDITORS)) select.add(new Option(name, id));
  select.value = [...select.options].some((option) => option.value === saved) ? saved : 'github';
  select.addEventListener('change', () => {
    try {
      localStorage.setItem(KEY, select.value);
    } catch {}
    open(select.value);
  });
  label.append(select);
  const header = document.querySelector('.md-header__inner');
  header?.insertBefore(label, header.querySelector('[data-md-component="palette"]'));
  open(select.value);
})();
