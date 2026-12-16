import { render } from '@testing-library/react';
import { useLayoutEffect, useRef } from 'react';
import { describe, expect, it } from 'vitest';
import { useCommittedElement } from './useCommittedElement';

function Host({ tag, seen }: { tag: 'div' | 'section'; seen: (Element | null)[] }) {
  const ref = useRef<HTMLElement | null>(null);
  const el = useCommittedElement(ref);
  useLayoutEffect(() => {
    seen.push(el);
  }, [el, seen]);
  const Tag = tag;
  return <Tag ref={ref} />;
}

describe('useCommittedElement', () => {
  it('follows a new element rendered under the same ref', () => {
    const seen: (Element | null)[] = [];
    const { rerender, container } = render(<Host tag="div" seen={seen} />);
    expect(seen.at(-1)).toBe(container.querySelector('div'));
    rerender(<Host tag="section" seen={seen} />);
    expect(seen.at(-1)).toBe(container.querySelector('section'));
  });

  it('keeps one element across renders that leave it in place', () => {
    const seen: (Element | null)[] = [];
    const { rerender } = render(<Host tag="div" seen={seen} />);
    rerender(<Host tag="div" seen={seen} />);
    expect(seen.filter((e) => e !== null)).toHaveLength(1);
  });
});
