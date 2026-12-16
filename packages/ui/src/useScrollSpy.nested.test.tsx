import { useRef, type ReactNode } from 'react';
import { act, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useScrollSpy } from './useScrollSpy';

/** Where each section's top is, by its spy and id, below its container's. */
const TOPS: Record<string, number> = { 'outer one': -300, 'inner one': -280, 'inner two': -10, 'outer two': 500 };

const pinned = (name: string) => (el: HTMLElement | null) => {
  if (el) el.getBoundingClientRect = () => ({ top: TOPS[name], left: 0 }) as DOMRect;
};

/** A spied container of `one` and `two`, with `children` in its first section. */
function Spied({ name, children }: { name: string; children?: ReactNode }) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const spy = useScrollSpy({ rootRef, ids: ['one', 'two'] });
  return (
    <div>
      <div ref={rootRef} data-testid={name}>
        <section data-spy-section="one" ref={pinned(`${name} one`)}>{children}</section>
        <section data-spy-section="two" ref={pinned(`${name} two`)} />
      </div>
      <output data-testid={`${name} active`}>{spy.active ?? 'none'}</output>
      <button type="button" onClick={() => spy.scrollTo('two')}>{`${name} to two`}</button>
    </div>
  );
}

const active = (name: string) => screen.getByTestId(`${name} active`).textContent;

describe('a spied container in a section of another, with the same ids', () => {
  it('each reports by its own sections', () => {
    render(<Spied name="outer"><Spied name="inner" /></Spied>);
    expect([active('outer'), active('inner')]).toEqual(['one', 'two']);
    act(() => void screen.getByTestId('outer').dispatchEvent(new Event('scroll')));
    expect([active('outer'), active('inner')]).toEqual(['one', 'two']);
  });

  it('scrolls to the section of its own', () => {
    render(<Spied name="outer"><Spied name="inner" /></Spied>);
    const scrollTo = vi.fn();
    screen.getByTestId('outer').scrollTo = scrollTo as never;
    act(() => screen.getByRole('button', { name: 'outer to two' }).click());
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 500 }));
  });
});
