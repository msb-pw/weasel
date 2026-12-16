import { beforeAll } from 'vitest';
import { screen } from '@testing-library/react';
import type { GradientPaint } from '@weasel-js/paint';
import { describeEditProtocol } from '../../testing/describeEditProtocol.fixtures';
import { GradientHandles } from './GradientHandles';

const toScreen = (p: { x: number; y: number }) => ({ x: p.x * 2 + 10, y: p.y * 2 + 20 });
const toLocal = (p: { x: number; y: number }) => ({ x: (p.x - 10) / 2, y: (p.y - 20) / 2 });
const STOPS = [{ offset: 0, color: '#000000' }, { offset: 1, color: '#ffffff' }];

beforeAll(() => {
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 400, bottom: 300, width: 400, height: 300, toJSON: () => {} } as DOMRect;
  };
});

const end = () => screen.getByLabelText('Gradient end');

describeEditProtocol<GradientPaint>('GradientHandles', {
  value: { kind: 'linear-gradient', from: { x: 0, y: 0 }, to: { x: 50, y: 0 }, stops: STOPS, units: 'local' },
  render: (value, { onInput, onChange, onCancel }, hold) => (
    <GradientHandles
      value={value} onInput={onInput} onChange={onChange!} onCancel={onCancel}
      toScreen={toScreen} toLocal={toLocal} width={400} height={300} {...hold}
    />
  ),
  drawn: () => [end().getAttribute('cx'), end().getAttribute('cy')],
  drag: {
    target: end,
    from: { clientX: 110, clientY: 20 }, to: { clientX: 150, clientY: 80 }, past: { clientX: 200, clientY: 120 },
    second: () => screen.getByLabelText('Gradient start'),
  },
  key: { target: end, key: 'ArrowRight' },
  without: () => ({ kind: 'conic-gradient', center: { x: 0, y: 0 }, angle: 1, stops: STOPS }),
  elsewhere: (value) => ({ ...value, stops: [STOPS[0]!, { offset: 1, color: '#ff0000' }] }),
});
