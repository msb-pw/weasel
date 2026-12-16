import { afterEach, expect, test } from 'vitest';
import { captureHost } from '@weasel-js/forge/testing/shell';

const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const fn of cleanups.splice(0)) fn();
});

function attached<E extends Element>(el: E): E {
  document.body.append(el);
  cleanups.push(() => el.remove());
  return el;
}

// Only a real browser cascades a shadow root's scoped rules, which the capture has to restate.
test("a capture keeps the styles a web component's shadow root scoped to it, and leaks none of them", () => {
  const host = attached(document.createElement('div'));
  host.innerHTML = '<x-badge><b>slotted</b></x-badge><span class="label">outside</span>';
  host.querySelector('x-badge')!.attachShadow({ mode: 'open' }).innerHTML =
    '<style>:host{display:block;padding:7px}.label{color:rgb(1, 2, 3)}.label::before{content:"*";color:rgb(7, 8, 9)}' +
    '::slotted(b){color:rgb(4, 5, 6)}</style><span class="label">inside</span><span class="plain">plain</span><slot></slot>';

  const markup = captureHost(host).markup;
  const picture = new DOMParser().parseFromString(markup, 'image/svg+xml');
  // Only what differs from a bare element of the tag is written: a plain element carries no style, and the picture's
  // inline styles stay a few declarations each (a rendered box adds its used sizes) rather than every computed property.
  expect(picture.querySelector('.plain')?.getAttribute('style')).toBeNull();
  const inline = Array.from(picture.querySelectorAll('[style]'), (el) => el.getAttribute('style') ?? '');
  expect(inline.join('')).not.toBe('');
  for (const style of inline) expect(style.split(';').filter((d) => d.trim()).length).toBeLessThanOrEqual(16);

  const root = attached(document.importNode(picture.querySelector('[data-fg-capture]')!, true));
  const [inside, outside] = Array.from(root.querySelectorAll<HTMLElement>('.label'));

  expect(getComputedStyle(root.querySelector('x-badge')!).paddingTop).toBe('7px');
  expect(getComputedStyle(inside!).color).toBe('rgb(1, 2, 3)');
  expect(getComputedStyle(inside!, '::before').content).toBe('"*"');
  expect(getComputedStyle(inside!, '::before').color).toBe('rgb(7, 8, 9)');
  expect(getComputedStyle(root.querySelector('b')!).color).toBe('rgb(4, 5, 6)');
  // The shadow root's own sheet is not carried, so its `.label` rule reaches nothing outside the component.
  expect(getComputedStyle(outside!).color).not.toBe('rgb(1, 2, 3)');
});
