// On the ontology page, keeps the header's Ontology / Reference / Guide strip (hooks/views.py) on the section
// scrolled into view: its reference page and its chapter, or a disabled segment where there is none yet.
(() => {
  const data = document.getElementById('guide-views-map');
  const strip = document.querySelector('.guide-views');
  if (!data || !strip) return;
  const { sections, fronts, missing } = JSON.parse(data.textContent);
  const cells = [...strip.querySelectorAll('a')].slice(1);
  const headings = [...document.querySelectorAll('.md-content h3[id]')].filter((h) => h.id in sections);
  const header = document.querySelector('.md-header');
  let shown;

  function follow() {
    // The last section whose heading has passed under the header; above the first one, the front pages.
    const line = header.getBoundingClientRect().bottom + 24;
    let id = null;
    for (const h of headings) {
      if (h.getBoundingClientRect().top > line) break;
      id = h.id;
    }
    if (id === shown) return;
    shown = id;
    const targets = id ? sections[id] : fronts;
    cells.forEach((cell, i) => {
      if (targets[i]) {
        cell.href = targets[i];
        cell.removeAttribute('aria-disabled');
        cell.removeAttribute('title');
      } else {
        cell.removeAttribute('href');
        cell.setAttribute('aria-disabled', 'true');
        cell.title = missing[i];
      }
    });
  }

  let queued = false;
  addEventListener(
    'scroll',
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        follow();
      });
    },
    { passive: true },
  );
  follow();
})();
