/**
 * Focus read from the page's own document, and input heard on it. An element can be drawn in a popout's document or in
 * a shadow root, whose focus and events the ambient `document` and `window` never see.
 *
 * `getComputedStyle` is left out: it reads an element of any document. So are page-wide events (`hashchange`,
 * `popstate`, `pagehide`, `storage`, `message`, `resize`).
 */
const PAGE = '/^(document|window|globalThis)$/';
const onPage = (path) => `:matches([${path}.name=${PAGE}], [${path}.property.name='document'][${path}.object.name=/^(window|globalThis)$/])`;

export const AMBIENT_INPUT = [{
  selector: [
    `MemberExpression[property.name='activeElement']${onPage('object')}`,
    `CallExpression[callee.property.name='getSelection']${onPage('callee.object')}`,
  ].join(', '),
  message: "Read focus and the DOM selection from an element's own document (el.ownerDocument), or from its root node (el.getRootNode()) where it may be in a shadow tree: the page's is another document for anything drawn in a popout.",
}, {
  selector: `CallExpression[callee.property.name='addEventListener'][arguments.0.value=/^(pointer|mouse|touch|key|focus|select|scroll)|^(blur|wheel|click|dblclick|contextmenu)$/]${onPage('callee.object')}`,
  message: "Listen on an element's own document or window (el.ownerDocument, el.ownerDocument.defaultView): the page's never hears input in a popout.",
}];
