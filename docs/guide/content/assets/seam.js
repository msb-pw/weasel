// A seam on the right sidebar's inner edge that sets the body column's width (--guide-column, read by
// extra.css's .md-grid rule), kept across reloads. Double-click puts back the default; the arrows step it,
// Home makes it narrowest and End as wide as the window holds.
(() => {
  const sidebar = document.querySelector('.md-sidebar--secondary');
  const content = document.querySelector('.md-content');
  if (!sidebar || !content) return;

  const KEY = 'guide.column';
  const MIN = 480;
  const STEP = 16;
  const root = document.documentElement;

  const seam = document.createElement('div');
  seam.className = 'guide-seam';
  seam.tabIndex = 0;
  seam.setAttribute('role', 'separator');
  seam.setAttribute('aria-orientation', 'vertical');
  seam.setAttribute('aria-label', 'Column width');
  seam.title = 'Drag to resize the page; double-click to reset';
  sidebar.append(seam);

  // The column as --guide-column counts it: .md-content less its two 1.2rem gutters.
  const width = () => content.getBoundingClientRect().width - 2.4 * parseFloat(getComputedStyle(root).fontSize);

  function set(px) {
    if (px === null) {
      root.style.removeProperty('--guide-column');
      localStorage.removeItem(KEY);
    } else {
      const want = Math.max(MIN, Math.round(Math.min(px, innerWidth)));
      root.style.setProperty('--guide-column', `${want}px`);
      // Past what the window holds the grid stops growing, so what is kept is the width it reached.
      const got = Math.round(width());
      if (got < want) root.style.setProperty('--guide-column', `${got}px`);
      localStorage.setItem(KEY, root.style.getPropertyValue('--guide-column'));
    }
    seam.setAttribute('aria-valuenow', String(Math.round(width())));
  }

  const kept = localStorage.getItem(KEY);
  if (kept) root.style.setProperty('--guide-column', kept);
  seam.setAttribute('aria-valuemin', String(MIN));
  seam.setAttribute('aria-valuenow', String(Math.round(width())));

  seam.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    seam.setPointerCapture(event.pointerId);
    const x0 = event.clientX;
    const w0 = width();
    root.classList.add('guide-seam-dragging');
    // The grid is centered, so its right side moves half as far as it grows: the column grows twice the
    // pointer's travel to keep the seam under the pointer.
    const move = (e) => set(w0 + 2 * (e.clientX - x0));
    const end = () => {
      seam.removeEventListener('pointermove', move);
      root.classList.remove('guide-seam-dragging');
    };
    seam.addEventListener('pointermove', move);
    seam.addEventListener('pointerup', end, { once: true });
    seam.addEventListener('pointercancel', end, { once: true });
  });

  seam.addEventListener('dblclick', () => set(null));

  seam.addEventListener('keydown', (event) => {
    const step = event.shiftKey ? 4 * STEP : STEP;
    if (event.key === 'ArrowLeft') set(width() - step);
    else if (event.key === 'ArrowRight') set(width() + step);
    else if (event.key === 'Home') set(MIN);
    else if (event.key === 'End') set(Infinity);
    else return;
    event.preventDefault();
  });
})();
