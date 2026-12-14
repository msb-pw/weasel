import '@weasel-js/theme/tokens.css';
import { cleanup, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { PropertyField, PropertyList } from '@weasel-js/ui/components/Properties';
import { renderWithIcons } from '@weasel-js/ui/testing/withIcons';

// A radio set across a paired list sits under its label in the list's own columns, from the left: the layout is
// the browser's to resolve, since it rests on subgrid.

afterEach(cleanup);

const OPTIONS = [
  { value: 'straight', label: 'Straight' },
  { value: 'elbow', label: 'Elbow' },
  { value: 'curved', label: 'Curved' },
];

it('puts each radio of a spanning set in a column of the list, from the left, under its label', () => {
  renderWithIcons(
    <div style={{ width: 304 }}>
      <PropertyList pack="pairs">
        <PropertyField kind="enum" control="radio" label="Style" name="Style" value="elbow" options={OPTIONS} onChange={() => {}} span />
      </PropertyList>
    </div>,
  );
  const list = screen.getByRole('radiogroup').closest('[class*="list"]')!.getBoundingClientRect();
  const label = screen.getByRole('radiogroup').previousElementSibling!.getBoundingClientRect();
  const [straight, elbow, curved] = screen.getAllByRole('radio').map((r) => r.closest('label')!.getBoundingClientRect());
  const column = (list.width - Number.parseFloat(getComputedStyle(screen.getByRole('radiogroup').closest('[class*="list"]')!).columnGap)) / 2;

  expect(straight.left).toBeCloseTo(list.left, 0);
  expect(curved.left).toBeCloseTo(list.left, 0);
  expect(elbow.left).toBeCloseTo(list.left + list.width - column, 0);
  expect(straight.top).toBeCloseTo(elbow.top, 0);
  expect(curved.top).toBeGreaterThan(straight.bottom - 1);
  expect(straight.top).toBeGreaterThan(label.bottom - 1);
});
