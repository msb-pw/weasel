import { act, render } from '@testing-library/react';
import { Dialog } from '@weasel-js/ui/components/Dialog';
import { OverlayPortalProvider } from '@weasel-js/ui/portal-host';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { Lightbox } from './Lightbox';

/** A lightbox and a dialog held to one box, with the rest of the page beside them. */
function Page({ lightbox, dialog }: { lightbox: boolean; dialog: boolean }) {
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  return (
    <div ref={setBox}>
      <div data-testid="page" />
      <Lightbox expanded={lightbox} onExpandedChange={() => {}}>
        <div />
      </Lightbox>
      {box && (
        <OverlayPortalProvider container={box} contained>
          <Dialog open={dialog} title="Over">
            <button type="button">inside</button>
          </Dialog>
        </OverlayPortalProvider>
      )}
    </div>
  );
}

describe('a dialog over a lightbox', () => {
  for (const [name, between] of [
    ['the dialog first', { lightbox: true, dialog: false }],
    ['the lightbox first', { lightbox: false, dialog: true }],
  ] as const) {
    it(`keeps the page inert until both have closed, ${name}`, () => {
      const view = render(<Page lightbox dialog={false} />);
      const inert = () => view.getByTestId('page').hasAttribute('inert');
      act(() => view.rerender(<Page lightbox dialog />));
      expect(inert()).toBe(true);
      act(() => view.rerender(<Page {...between} />));
      expect(inert()).toBe(true);
      act(() => view.rerender(<Page lightbox={false} dialog={false} />));
      expect(inert()).toBe(false);
    });
  }
});
