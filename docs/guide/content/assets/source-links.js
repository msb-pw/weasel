// Where a code name's source link opens. hooks/source_links.py writes each link to GitHub; under dev:guide it also
// says where the checkout is, and this adds a "Source" switch to the header that opens links in an editor instead.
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

  function open(where) {
    const editor = EDITORS[where]?.[1];
    for (const a of links) {
      const local = editor && a.dataset.file;
      a.href = local ? editor(`${root}/${a.dataset.file}`, a.dataset.line) : a.dataset.github;
      // GitHub opens beside the page; an editor's scheme leaves the page where it is.
      if (local) a.removeAttribute('target');
      else a.target = '_blank';
    }
  }

  const root = document.querySelector('meta[name="guide-source-root"]')?.content;
  if (!root) return open('github');

  let saved = 'github';
  try {
    saved = localStorage.getItem(KEY) ?? saved;
  } catch {}
  const label = document.createElement('label');
  label.className = 'guide-source';
  label.append('Source ');
  const select = document.createElement('select');
  select.add(new Option('GitHub', 'github'));
  for (const [id, [name]] of Object.entries(EDITORS)) select.add(new Option(name, id));
  select.value = saved in EDITORS ? saved : 'github';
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
