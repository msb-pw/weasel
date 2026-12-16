import { beforeAll } from 'vitest';
import type { Band } from '@weasel-js/quantity';
import { describeEditProtocol } from '../../testing/describeEditProtocol.fixtures';
import { BandEditor } from './BandEditor';

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: 400, bottom: 40, width: 400, height: 40, toJSON: () => {} } as DOMRect;
  };
});

interface Banded {
  bands: Band<string>[];
  min: number;
  max: number;
}

const VALUE: Banded = { bands: [{ from: 0, data: 'a' }, { from: 20, data: 'b' }, { from: 60, data: 'c' }], min: 0, max: 100 };
const seam = (k: number) => document.querySelectorAll('[data-band-strip] [role="slider"]')[k]!;
const edge = (which: 'min' | 'max') => document.querySelector(`[data-range-edge="${which}"]`)!;
const body = () => document.querySelector('[data-band-index="1"]')!;
const at = (clientX: number) => ({ clientX, clientY: 20 });
const drawn = () => [seam(0), seam(1), edge('min'), edge('max')].map((el) => el?.getAttribute('aria-valuenow'));
const without = (v: Banded): Banded => ({ ...v, bands: v.bands.slice(0, 2) });
const elsewhere = (v: Banded): Banded => ({ ...v, bands: v.bands.map((b, i) => (i === 2 ? { ...b, data: 'z' } : b)) });

const seams = {
  value: VALUE, drawn, without, elsewhere,
  render: (value, { onInput, onChange, onCancel }, hold) => (
    <BandEditor
      value={value.bands} min={value.min} max={value.max} scale="linear" onRangeChange={() => {}}
      onInput={onInput && ((bands) => onInput({ ...value, bands }))} onChange={(bands) => onChange!({ ...value, bands })}
      onCancel={onCancel} {...hold}
    />
  ),
} satisfies Parameters<typeof describeEditProtocol<Banded>>[1];

describeEditProtocol<Banded>('BandEditor, a seam,', {
  ...seams,
  elsewhere: (v) => ({ ...v, bands: v.bands.map((b, i) => (i === 2 ? { from: 70, data: 'z' } : b)) }),
  drag: { target: () => seam(0), from: at(80), to: at(100), past: at(120), second: () => edge('max') },
  key: { target: () => seam(0), key: 'ArrowRight' },
});

describeEditProtocol<Banded>('BandEditor, a band,', {
  ...seams,
  drag: { target: body, from: at(160), to: at(180), past: at(200), second: () => seam(0) },
});

describeEditProtocol<Banded>('BandEditor, an end of its range,', {
  ...seams,
  render: (value, { onInput, onChange, onCancel }, hold) => (
    <BandEditor
      value={value.bands} min={value.min} max={value.max} scale="linear" onChange={() => {}}
      onRangeInput={onInput && ((min, max, bands) => onInput({ bands, min, max }))}
      onRangeChange={(min, max, bands) => onChange!({ bands, min, max })}
      onCancel={onCancel} {...hold}
    />
  ),
  // Pressed off the end's own place, which its start is still.
  drag: { target: () => edge('max'), from: at(398), to: at(360), past: at(320), second: () => seam(0) },
  key: { target: () => edge('max'), key: 'ArrowLeft' },
});
