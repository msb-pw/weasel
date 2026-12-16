import { describe, expect, it } from 'vitest';
import { claimAttribute } from './claimAttribute';

const NAME = 'data-mode';

function element(before?: string): { el: Element; read: () => string | null } {
  const el = document.createElement('div');
  if (before !== undefined) el.setAttribute(NAME, before);
  return { el, read: () => el.getAttribute(NAME) };
}

describe('claimAttribute', () => {
  it('shows the newest claim, then the one beneath, then what was there before', () => {
    for (const before of [undefined, '', 'own']) {
      const { el, read } = element(before);
      const a = claimAttribute(el, NAME, 'a');
      const b = claimAttribute(el, NAME, 'b');
      expect(read()).toBe('b');
      b.release();
      expect(read()).toBe('a');
      a.release();
      expect(read()).toBe(before ?? null);
    }
  });

  it('keeps the newest shown while an older claim changes or leaves', () => {
    const { el, read } = element();
    const a = claimAttribute(el, NAME, 'a');
    const b = claimAttribute(el, NAME, 'b');
    a.set('a2');
    expect(read()).toBe('b');
    a.raise();
    expect(read()).toBe('a2');
    b.release();
    expect(read()).toBe('a2');
    a.release();
    a.release();
    a.set('late');
    a.raise();
    expect(read()).toBeNull();
  });

  it('leaves alone what an app wrote while it was claimed', () => {
    const { el, read } = element('own');
    const a = claimAttribute(el, NAME, 'a');
    const b = claimAttribute(el, NAME, 'b');
    el.setAttribute(NAME, 'app');
    b.release();
    expect(read()).toBe('app');
    a.release();
    expect(read()).toBe('app');
  });

  it('leaves an attribute an app removed while it was claimed removed', () => {
    const { el, read } = element('own');
    const a = claimAttribute(el, NAME, 'a');
    el.removeAttribute(NAME);
    a.release();
    expect(read()).toBeNull();
  });

  it('gives back an app value that a later claim was written over', () => {
    const { el, read } = element('own');
    const a = claimAttribute(el, NAME, 'a');
    el.setAttribute(NAME, 'app');
    a.set('a2');
    expect(read()).toBe('a2');
    a.release();
    expect(read()).toBe('app');
  });

  it('starts afresh once every claim is gone', () => {
    const { el, read } = element('own');
    claimAttribute(el, NAME, 'a').release();
    el.setAttribute(NAME, 'next');
    claimAttribute(el, NAME, 'a').release();
    expect(read()).toBe('next');
  });
});
