import { describe, it, expect, expectTypeOf } from 'vitest';
import {
  SHIPPED_TAGS, IMPLICIT_CAPABILITIES, capabilitiesAllowing, capabilitiesBarring, checkCapabilities,
  isCapabilityPattern, isCapabilityTag, isShippedTag, nounOf, verbOf,
} from './capabilities';

describe('capabilities', () => {
  it('ships every tag as noun.verb', () => {
    expect(SHIPPED_TAGS.filter((tag) => !isCapabilityTag(tag))).toEqual([]);
  });

  it('allows every navigate tag implicitly', () => {
    expect(IMPLICIT_CAPABILITIES).toEqual(['*.navigate']);
    expect(capabilitiesAllowing([]).has('view.navigate')).toBe(true);
    expect(capabilitiesBarring(['*.*']).has('view.navigate')).toBe(true);
  });

  it('keeps the tag lists every registry shares frozen', () => {
    expect(Object.isFrozen(SHIPPED_TAGS)).toBe(true);
    expect(Object.isFrozen(IMPLICIT_CAPABILITIES)).toBe(true);
  });

  it('splits a tag into its noun and verb, a namespaced noun whole', () => {
    expect([nounOf('path.create'), verbOf('path.create')]).toEqual(['path', 'create']);
    expect([nounOf('boxes:link.create'), verbOf('boxes:link.create')]).toEqual(['boxes:link', 'create']);
  });

  it.each([
    ['path.create', true, true],
    ['boxes:link.create', true, true],
    ['path.*', false, true],
    ['*.edit', false, true],
    ['*.*', false, true],
    ['path.draw', false, false],
    ['path', false, false],
    ['.create', false, false],
    ['a.b.create', false, false],
    ['pa*th.create', false, false],
    ['my path.create', false, false],
  ])('%s is a tag: %s, a pattern: %s', (text, tag, pattern) => {
    expect(isCapabilityTag(text)).toBe(tag);
    expect(isCapabilityPattern(text)).toBe(pattern);
  });

  it('matches a pattern by its whole parts', () => {
    const allowed = capabilitiesAllowing(['path.*', '*.sample', 'text.edit']);
    expect(['path.create', 'path.edit', 'color.sample', 'text.edit'].every((t) => allowed.has(t))).toBe(true);
    expect(['text.create', 'shape.create', 'paths.edit', 'path'].some((t) => allowed.has(t))).toBe(false);
  });

  it('bars what a pattern matches and allows every other well-formed tag', () => {
    const allowed = capabilitiesBarring(['*.create', 'anchors.edit']);
    expect(allowed.has('boxes:link.create')).toBe(false);
    expect(allowed.has('anchors.edit')).toBe(false);
    expect(allowed.has('boxes:link.edit')).toBe(true);
    expect(allowed.has('not a tag')).toBe(false);
  });

  it('throws on a malformed tag, naming its owner, and on a wildcard where only tags go', () => {
    expect(() => checkCapabilities(['path.create', 'path.draw'], 'tool "pen"')).toThrow(/tool "pen" names capability "path.draw"/);
    expect(() => checkCapabilities(['path.*'], 'tool "pen"')).toThrow();
    expect(() => checkCapabilities(['path.*', '*.*'], 'mode "m"', true)).not.toThrow();
  });

  it('isShippedTag narrows to the shipped literals and leaves other strings as strings', () => {
    const seen: number[] = [];
    for (const tag of ['text.edit', 'app:tag.edit'] as string[]) {
      if (isShippedTag(tag)) {
        expectTypeOf(tag).toEqualTypeOf<(typeof SHIPPED_TAGS)[number]>();
        seen.push(SHIPPED_TAGS.indexOf(tag));
      } else {
        expectTypeOf(tag).toEqualTypeOf<string>();
        seen.push(tag.length);
      }
    }
    expect(seen).toEqual([SHIPPED_TAGS.indexOf('text.edit'), 'app:tag.edit'.length]);
  });
});
