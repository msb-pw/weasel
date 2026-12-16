import { render } from '@testing-library/react';
import { useLayoutEffect, useRef } from 'react';
import { describe, expect, it } from 'vitest';
import { useCommittedElement } from './useCommittedElement';

function Host({ tag, seen }: { tag: 'a' | 'b'; seen: (Element | null)[] }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const el = useCommittedElement(ref);
  useLayoutEffect(() => {
    seen.push(el);
  }, [el, seen]);
  return <div key={tag} ref={ref} data-tag={tag} />;
}

describe('useCommittedElement', () => {
  it('follows a new element rendered under the same ref', () => {
    const seen: (Element | null)[] = [];
    const { rerender, container } = render(<Host tag="a" seen={seen} />);
    expect(seen.at(-1)).toBe(container.querySelector('[data-tag=a]'));
    rerender(<Host tag="b" seen={seen} />);
    expect(seen.at(-1)).toBe(container.querySelector('[data-tag=b]'));
  });

  it('keeps one element across renders that leave it in place', () => {
    const seen: (Element | null)[] = [];
    const { rerender } = render(<Host tag="a" seen={seen} />);
    rerender(<Host tag="a" seen={seen} />);
    expect(seen.filter((e) => e !== null)).toHaveLength(1);
  });
});
