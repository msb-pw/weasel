import { expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { withAlpha01 } from '@weasel-js/paint';
import { describeEditProtocol, type EditSubject } from '../../testing/describeEditProtocol.fixtures';
import { ColorField } from './ColorField';

const chip = () => screen.getByLabelText<HTMLInputElement>('Fill');
const range = () => screen.getByLabelText<HTMLInputElement>('Fill opacity');
const pick = (rgb: string) => fireEvent.input(chip(), { target: { value: rgb } });
const at = (clientX: number) => ({ clientX, clientY: 0 });

/** Written as no preview is, so a start that comes back rounded or respelled shows. */
const WRITTEN = 'rgba(17, 34, 51, 0.404)';

const subject = (alpha: boolean): EditSubject<string> => ({
  value: WRITTEN,
  render: (value, { onInput, onChange, onCancel }, hold) => (
    <ColorField aria-label="Fill" alpha={alpha} value={value} onInput={onInput} onChange={onChange!} onCancel={onCancel} {...hold} />
  ),
  drawn: () => [chip().value, ...(alpha ? [range().value, range().nextElementSibling!.textContent] : [])],
});
const entry = { enter: pick, from: '#112233', to: '#445566', past: '#778899', unmount: 'cancels' } as const;

describeEditProtocol("ColorField's color, its picker closed,", {
  ...subject(true),
  entry: { ...entry, leave: () => fireEvent(chip(), new Event('change', { bubbles: true })) },
});

describeEditProtocol("ColorField's color, with no opacity slider and left by a blur,", {
  ...subject(false),
  entry: { ...entry, leave: () => fireEvent.blur(chip()) },
});

describeEditProtocol("ColorField's opacity", {
  ...subject(true),
  drag: {
    target: range, from: at(40), to: at(55), past: at(70),
    // A browser sends an input only where the value moves.
    native: {
      input: ({ clientX }) => { if (range().value !== String(clientX)) fireEvent.input(range(), { target: { value: String(clientX) } }); },
      change: () => { fireEvent.change(range()); },
    },
  },
  elsewhere: (value) => withAlpha01('#abcdef', value === WRITTEN ? 0.404 : parseInt(value.slice(7), 16) / 255),
});

it("keeps an owner's change to the opacity through a pick that is canceled", () => {
  const calls: string[] = [];
  const at = (value: string) => (
    <ColorField aria-label="Fill" alpha value={value} onInput={(hex) => calls.push(hex)} onChange={() => {}} onCancel={() => calls.push('cancel')} />
  );
  const { rerender, unmount } = render(at('#11223380'));
  pick('#445566');
  rerender(at('#44556640'));
  unmount();
  expect(calls).toEqual(['#44556680', '#11223340', 'cancel']);
});
