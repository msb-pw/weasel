import { composedParentOf, isElement } from './domNode';

/** The nearest element strictly above `el`, as laid out, that matches `boundary`: the instance `el` belongs to. An
 *  element that is itself an instance's root belongs to the instance around it. The walk leaves a shadow root by its
 *  host. */
export function instanceRootOf(el: Element, boundary: string): Element | null {
  let at = composedParentOf(el);
  while (at && !at.matches(boundary)) at = composedParentOf(at);
  return at;
}

/** Whether no instance stands between `el` and `root`, which need not match `boundary` itself. */
function isOwn(root: Element, el: Element, boundary: string): boolean {
  let at = composedParentOf(el);
  while (at && at !== root && !at.matches(boundary)) at = composedParentOf(at);
  return at === root;
}

/** The elements under `root` matching `selector` that belong to `root` and not to an instance nested in it, in
 *  document order. `boundary` is a selector every instance's root matches. Does not look into shadow roots. */
export function ownMatches<E extends Element = HTMLElement>(root: Element, selector: string, boundary: string): E[] {
  return Array.from(root.querySelectorAll<E>(selector)).filter((el) => isOwn(root, el, boundary));
}

/** `root`'s own element matching `selector` that `target` lies in or is. A target in a nested instance answers with
 *  the element of `root` holding that instance, never `root` itself. Null outside `root`, as for an event bubbling from
 *  a React portal. */
export function ownClosest<E extends Element = HTMLElement>(
  root: Element, target: EventTarget | null, selector: string, boundary: string,
): E | null {
  if (!isElement(target)) return null;
  let found: Element | null = null;
  let at: Element | null = target;
  for (; at && at !== root; at = composedParentOf(at)) {
    // What was found below a nested instance's root is that instance's; its root is this one's.
    if (at.matches(boundary)) found = null;
    if (found === null && at.matches(selector)) found = at;
  }
  return at === root ? (found as E | null) : null;
}
