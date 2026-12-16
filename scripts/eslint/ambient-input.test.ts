import { RuleTester } from 'eslint';
import { builtinRules } from 'eslint/use-at-your-own-risk';
import tsParser from '@typescript-eslint/parser';
import { afterAll, describe, it } from 'vitest';
import { AMBIENT_INPUT } from './ambient-input.mjs';

RuleTester.afterAll = afterAll;
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

const tester = new RuleTester({ languageOptions: { parser: tsParser, ecmaVersion: 2023, sourceType: 'module' } });
const options = AMBIENT_INPUT;
const [FOCUS, LISTEN] = AMBIENT_INPUT.map((entry) => entry.message);
const ok = (code: string) => ({ code, options });
const reports = (message: string | undefined) => (code: string) => ({ code, options, errors: [{ message: message! }] });

tester.run('no-restricted-syntax: ambient focus and input', builtinRules.get('no-restricted-syntax')!, {
  valid: [
    'el.ownerDocument.activeElement;',
    '(el.getRootNode() as ShadowRoot).activeElement;',
    'el.ownerDocument.getSelection();',
    'scene.getSelection();',
    'getSelection();',
    "el.ownerDocument.addEventListener('pointerdown', f);",
    "const doc = el.ownerDocument; doc.addEventListener('keydown', f, true);",
    "el.ownerDocument.defaultView?.addEventListener('scroll', f);",
    'getComputedStyle(el); window.getComputedStyle(el);',
    // Page-wide events, which no element's document has to itself.
    ...['hashchange', 'popstate', 'pagehide', 'storage', 'message', 'resize', 'visibilitychange']
      .map((type) => `window.addEventListener('${type}', f);`),
    // Taking one off is reported where it was put on; a type known only at run time is not read.
    "window.removeEventListener('keydown', f);",
    'window.addEventListener(type, f);',
  ].map(ok),
  invalid: [
    ...[
      'document.activeElement;',
      'document?.activeElement;',
      'window.document.activeElement;',
      'if (el.contains(document.activeElement)) f();',
      'document.getSelection();',
      'window.getSelection()?.getRangeAt(0);',
      'globalThis.getSelection();',
    ].map(reports(FOCUS)),
    ...['pointerdown', 'pointermove', 'mousedown', 'touchstart', 'keydown', 'keyup', 'focusin', 'focusout', 'blur', 'selectionchange', 'scroll', 'wheel', 'click', 'contextmenu']
      .map((type) => `document.addEventListener('${type}', f, true);`).map(reports(LISTEN)),
    ...[
      "window.addEventListener('keydown', f);",
      "window?.addEventListener('scroll', f, { passive: true });",
      "window.document.addEventListener('keydown', f);",
      "globalThis.addEventListener('blur', f);",
    ].map(reports(LISTEN)),
  ],
});
