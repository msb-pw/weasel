import { expect, it } from 'vitest';
import { boundsOfPath } from '@weasel-js/geom';
import { rectsToPath } from './textPainter';

it('keeps the fractions of line boxes far from 0', () => {
  const x = 4_000_000.3;
  const box = boundsOfPath(rectsToPath([{ x, y: 10, width: 50.25, height: 12 }, { x, y: 22, width: 30, height: 12 }]));
  expect(box.x).toBeCloseTo(x, 5);
  expect(box.width).toBeCloseTo(50.25, 5);
});
