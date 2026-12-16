import { keepLive } from './captureLive';

/** Rules the picture needs beside the inlined styles: each `::before` and `::after` a flattened element showed. */
interface ShadowCapture {
  rules: string[];
  next: number;
}

/** Elements whose style comes from the document and whose content the picture never shows. */
const UNSHOWN = new Set(['style', 'link', 'script', 'template']);
/** Inlined, these would start over in the picture rather than hold the live frame the computed values are of. */
const MOTION = /^(animation|transition)/;
const PSEUDOS = ['::before', '::after'] as const;
const MARK = 'data-fg-shadow';

/**
 * Flattens every open shadow root under `source`, the live host, into `copy`, its deep clone, and returns the rules
 * for the pseudo-elements it showed. A clone and a serializer carry no shadow root, and the picture is parsed as XML,
 * which has no declarative shadow DOM. So a host's copy holds its shadow content in place of its light children, each
 * `<slot>` holding what is assigned to it (or its fallback), and every element that came out of a shadow tree or was
 * slotted into one takes its computed style inline: the rules that styled it were scoped to a tree the picture no
 * longer has. A closed shadow root cannot be read, and is left out.
 */
export function flattenShadows(source: Element, copy: Element): string[] {
  const capture: ShadowCapture = { rules: [], next: 0 };
  const copies = copy.querySelectorAll('*');
  const hosts = Array.from(source.querySelectorAll('*'), (el, i) => [el, copies[i]!] as const).filter(([el]) => el.shadowRoot);
  for (const [el, out] of hosts) {
    // Inside a host flattened before it: its light copy was replaced, and the flattened copy came from the live tree.
    if (!copy.contains(out)) continue;
    restate(el, out, capture);
    out.replaceChildren(...flatChildren(el.shadowRoot!, capture));
  }
  return capture.rules;
}

function flatChildren(parent: ParentNode, capture: ShadowCapture): Node[] {
  return Array.from(parent.childNodes).flatMap((node) => flatNode(node, capture));
}

function flatNode(node: Node, capture: ShadowCapture): Node[] {
  if (node.nodeType !== Node.ELEMENT_NODE) return [node.cloneNode(false)];
  const el = node as Element;
  if (UNSHOWN.has(el.localName)) return [];
  const out = el.cloneNode(false) as Element;
  restate(el, out, capture);
  if (el.localName === 'slot') {
    const assigned = (el as HTMLSlotElement).assignedNodes();
    out.append(...(assigned.length > 0 ? assigned.flatMap((n) => flatNode(n, capture)) : flatChildren(el, capture)));
  } else {
    out.append(...flatChildren(el.shadowRoot ?? el, capture));
  }
  keepLive(el, out);
  return [out];
}

/** Writes `el`'s computed style onto `out`, and a rule for each of its pseudo-elements that shows content. */
function restate(el: Element, out: Element, capture: ShadowCapture): void {
  const view = el.ownerDocument.defaultView;
  if (!view || !('style' in out)) return;
  const style = (out as HTMLElement).style;
  const computed = view.getComputedStyle(el);
  for (const name of Array.from(computed)) if (!MOTION.test(name)) style.setProperty(name, computed.getPropertyValue(name));
  for (const pseudo of PSEUDOS) {
    const shown = view.getComputedStyle(el, pseudo);
    if (!shown.content || shown.content === 'none' || shown.content === 'normal') continue;
    if (!out.hasAttribute(MARK)) out.setAttribute(MARK, String(capture.next++));
    const body = Array.from(shown, (name) => (MOTION.test(name) ? '' : `${name}:${shown.getPropertyValue(name)};`)).join('');
    capture.rules.push(`[${MARK}="${out.getAttribute(MARK)}"]${pseudo}{${body}}`);
  }
}
