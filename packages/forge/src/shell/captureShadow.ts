import { type Baselines, createBaselines, differing, FLAT } from './captureBaseline';
import { keepLive } from './captureLive';

/** Rules the picture needs beside the inlined styles: each `::before` and `::after` a flattened element showed. */
interface ShadowCapture {
  rules: string[];
  next: number;
  baselines: Baselines;
}

/** Elements whose style comes from the document and whose content the picture never shows. */
const UNSHOWN = new Set(['style', 'link', 'script', 'template']);
const PSEUDOS = ['::before', '::after'] as const;
const MARK = 'data-fg-shadow';
/** What a pseudo-element computes with nothing set: an inline box, as a `<span>` has. */
const PSEUDO_BASE = { localName: 'span', namespaceURI: 'http://www.w3.org/1999/xhtml' };

/**
 * Flattens every open shadow root under `source`, the live host, into `copy`, its deep clone, and returns the rules
 * for the pseudo-elements it showed. A clone and a serializer carry no shadow root, and the picture is parsed as XML,
 * which has no declarative shadow DOM. So a host's copy holds its shadow content in place of its light children, each
 * `<slot>` holding what is assigned to it (or its fallback), and every element that came out of a shadow tree or was
 * slotted into one takes inline what its computed style holds beyond a bare element of its tag: the rules that styled
 * it were scoped to a tree the picture no longer has, and no document rule reached it (`FLAT_CSS`). A closed shadow
 * root cannot be read, and is left out.
 */
export function flattenShadows(source: Element, copy: Element): string[] {
  const capture: ShadowCapture = { rules: [], next: 0, baselines: createBaselines(source.ownerDocument) };
  try {
    const copies = copy.querySelectorAll('*');
    const hosts = Array.from(source.querySelectorAll('*'), (el, i) => [el, copies[i]!] as const).filter(([el]) => el.shadowRoot);
    for (const [el, out] of hosts) {
      // Inside a host flattened before it: its light copy was replaced, and the flattened copy came from the live tree.
      if (!copy.contains(out)) continue;
      restate(el, el.parentElement ?? source, out, capture);
      out.replaceChildren(...flatChildren(el.shadowRoot!, el, capture));
    }
  } finally {
    capture.baselines.dispose();
  }
  return capture.rules;
}

/** `parent`'s children flattened; `flatParent` is the element they inherit from, which a slot or a host can be. */
function flatChildren(parent: ParentNode, flatParent: Element, capture: ShadowCapture): Node[] {
  return Array.from(parent.childNodes).flatMap((node) => flatNode(node, flatParent, capture));
}

function flatNode(node: Node, flatParent: Element, capture: ShadowCapture): Node[] {
  if (node.nodeType !== Node.ELEMENT_NODE) return [node.cloneNode(false)];
  const el = node as Element;
  if (UNSHOWN.has(el.localName)) return [];
  const out = el.cloneNode(false) as Element;
  restate(el, flatParent, out, capture);
  if (el.localName === 'slot') {
    const assigned = (el as HTMLSlotElement).assignedNodes();
    out.append(...(assigned.length > 0 ? assigned.flatMap((n) => flatNode(n, el, capture)) : flatChildren(el, el, capture)));
  } else {
    out.append(...flatChildren(el.shadowRoot ?? el, el, capture));
  }
  keepLive(el, out);
  return [out];
}

/**
 * Writes onto `out` what `el` computes and a bare element of its tag under `flatParent` would not, and a rule for each
 * pseudo-element of `el` that shows content.
 */
function restate(el: Element, flatParent: Element, out: Element, capture: ShadowCapture): void {
  if (!('style' in out)) return;
  out.setAttribute(FLAT, '');
  const style = (out as HTMLElement).style;
  for (const [name, value] of differing(getComputedStyle(el), getComputedStyle(capture.baselines.of(flatParent, el)))) {
    style.setProperty(name, value, 'important');
  }
  for (const pseudo of PSEUDOS) {
    const shown = getComputedStyle(el, pseudo);
    if (!shown.content || shown.content === 'none' || shown.content === 'normal') continue;
    if (!out.hasAttribute(MARK)) out.setAttribute(MARK, String(capture.next++));
    const base = getComputedStyle(capture.baselines.of(el, PSEUDO_BASE));
    const body = differing(shown, base).map(([name, value]) => `${name}:${value} !important;`).join('');
    capture.rules.push(`[${MARK}="${out.getAttribute(MARK)}"]${pseudo}{${body}}`);
  }
}
