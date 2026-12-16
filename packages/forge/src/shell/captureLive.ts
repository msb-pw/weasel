/** What a story capture's clone of the host has to be told: the live state no clone or serializer carries. */

/** Pairs of each element `selector` finds in `source` with its counterpart in `copy`, a deep clone of it. */
function counterparts<E extends Element>(source: Element, copy: Element, selector: string): [E, E][] {
  const copies = copy.querySelectorAll<E>(selector);
  return Array.from(source.querySelectorAll<E>(selector), (el, i): [E, E] => [el, copies[i]!]);
}

/**
 * Writes each form control's live state onto its copy's attributes, which are all a clone and a serializer carry: what
 * was typed, ticked or picked. A password's value is left out, its markup's included, since the capture would hold it
 * in the clear.
 */
export function keepFormState(source: Element, copy: Element): void {
  for (const [el, out] of counterparts<HTMLInputElement>(source, copy, 'input')) keepInput(el, out);
  for (const [el, out] of counterparts<HTMLTextAreaElement>(source, copy, 'textarea')) out.textContent = el.value;
  for (const [el, out] of counterparts<HTMLOptionElement>(source, copy, 'option')) out.toggleAttribute('selected', el.selected);
  for (const [el, out] of counterparts<HTMLSelectElement>(source, copy, 'select')) keepSelect(el, out);
}

function keepInput(el: HTMLInputElement, out: HTMLInputElement): void {
  if (el.type === 'checkbox' || el.type === 'radio') keepChecked(el, out);
  else if (el.type === 'password') out.removeAttribute('value');
  else if (el.type !== 'file') out.setAttribute('value', el.value);
}

/** A single select with nothing picked picks its first option once it is markup again; a hidden blank one keeps it blank. */
function keepSelect(el: HTMLSelectElement, out: HTMLSelectElement): void {
  if (el.multiple || el.size > 1 || el.selectedIndex !== -1) return;
  const blank = out.ownerDocument.createElement('option');
  blank.setAttribute('selected', '');
  blank.setAttribute('disabled', '');
  blank.setAttribute('hidden', '');
  out.prepend(blank);
}

/**
 * What `keepFormState`, `keepCanvases` and `keepImages` write, for the one element `el` and its copy `out`, whose
 * children are already in place: for a copy not made by one deep clone, which those pair by position.
 */
export function keepLive(el: Element, out: Element): void {
  switch (el.localName) {
    case 'input': return keepInput(el as HTMLInputElement, out as HTMLInputElement);
    case 'textarea': out.textContent = (el as HTMLTextAreaElement).value; return;
    case 'option': out.toggleAttribute('selected', (el as HTMLOptionElement).selected); return;
    case 'select': return keepSelect(el as HTMLSelectElement, out as HTMLSelectElement);
    case 'canvas': return keepCanvas(el as HTMLCanvasElement, out as HTMLCanvasElement);
    case 'img': return keepImage(el as HTMLImageElement, out as HTMLImageElement);
  }
}

const MIXED = 'data-fg-indeterminate';

/** A checkbox or radio's `checked`, and a checkbox's mixed state, which only a property holds, as a mark `liveCss` reads. */
function keepChecked(el: HTMLInputElement, out: HTMLInputElement): void {
  out.toggleAttribute('checked', el.checked);
  if (el.type !== 'checkbox' || !el.indeterminate) return;
  const style = getComputedStyle(el);
  out.setAttribute(MIXED, style.appearance === 'none' ? '' : 'native');
  if (style.accentColor && style.accentColor !== 'auto') out.style.setProperty('--fg-mixed', style.accentColor);
}

/** `css` with each `:indeterminate` also matching a copy `keepFormState` marked mixed, as the live control matched it. */
export const liveCss = (css: string): string => css.replace(/:indeterminate\b/g, `:is(:indeterminate, [${MIXED}])`);

/** A stand-in for the platform's own mixed checkbox, which no markup can ask for, under any rule the story writes. */
export const LIVE_STATE_CSS = `:where([${MIXED}='native']){appearance:none;box-sizing:border-box;width:13px;height:13px;margin:3px 3px 3px 4px;border-radius:2px;background:var(--fg-mixed, AccentColor) linear-gradient(Canvas, Canvas) center / 7px 2px no-repeat}`;

/**
 * Paints each canvas in `copy` with its source's pixels, since a clone carries no bitmap. The copy stays a canvas, so
 * the story's rules for it, and its box, are as they were; the pixels fill its content box. A canvas that refuses to
 * be read (drawn from another origin) stays blank.
 */
export function keepCanvases(source: Element, copy: Element): void {
  for (const [el, out] of counterparts<HTMLCanvasElement>(source, copy, 'canvas')) keepCanvas(el, out);
}

function keepCanvas(el: HTMLCanvasElement, out: HTMLCanvasElement): void {
  let src: string;
  try {
    src = el.toDataURL();
  } catch {
    return;
  }
  out.style.setProperty('background-image', `url("${src}")`);
  out.style.setProperty('background-origin', 'content-box');
  out.style.setProperty('background-clip', 'content-box');
  out.style.setProperty('background-size', '100% 100%');
  out.style.setProperty('background-repeat', 'no-repeat');
}

/**
 * Swaps each `<img>` source in `copy` for a data URL of its decoded pixels, since an SVG drawn as an image loads no
 * URL it names. An image not yet decoded, or one that taints a canvas (another origin's), is left as it was.
 */
export function keepImages(source: Element, copy: Element): void {
  for (const [el, out] of counterparts<HTMLImageElement>(source, copy, 'img')) keepImage(el, out);
}

function keepImage(el: HTMLImageElement, out: HTMLImageElement): void {
  if (!el.complete || el.naturalWidth === 0 || (el.currentSrc || el.src).startsWith('data:')) return;
  const canvas = el.ownerDocument.createElement('canvas');
  canvas.width = el.naturalWidth;
  canvas.height = el.naturalHeight;
  let src: string;
  try {
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(el, 0, 0);
    src = canvas.toDataURL();
  } catch {
    return;
  }
  out.setAttribute('src', src);
  out.removeAttribute('srcset');
  out.removeAttribute('sizes');
  // A `<picture>`'s sources would choose again over the new source.
  if (out.parentElement?.localName === 'picture') {
    for (const choice of Array.from(out.parentElement.querySelectorAll(':scope > source'))) choice.remove();
  }
}
