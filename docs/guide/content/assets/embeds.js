// Points each embed at the Boxes app: the dev server beside dev:guide, or the build copied next to the site.
(() => {
  const DEV_GUIDE_PORT = '33457';
  const DEV_BOXES = `${location.protocol}//${location.hostname}:33458/weasel/boxes/`;
  const root = new URL(document.querySelector('script[src$="assets/embeds.js"]').src, location.href);
  const base = location.port === DEV_GUIDE_PORT ? DEV_BOXES : new URL('../boxes/', root).href;
  for (const frame of document.querySelectorAll('iframe[data-embed]')) {
    frame.src = `${base}?${frame.dataset.embed}`;
  }
})();
