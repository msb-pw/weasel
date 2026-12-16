import { fireEvent, screen } from '@testing-library/react';
import { seedMeshPatch, type MeshGradientPaint } from '@weasel-js/renderer/mesh';
import { describeEditProtocol, type EditSubject } from '../../testing/describeEditProtocol.fixtures';
import { MeshEditor } from './MeshEditor';

const seed = seedMeshPatch('#3366cc67');
const TWO: MeshGradientPaint = { ...seed, patches: [seed.patches[0]!, seed.patches[0]!] };

const chip = () => screen.getByLabelText<HTMLInputElement>('Patch 2 corner 3');
const range = (corner = 3) => screen.getByLabelText<HTMLInputElement>(`Patch 2 corner ${corner} opacity`);
/** Whether its patch has gone, and the browser's drag with it. */
const gone = () => screen.queryByLabelText('Patch 2 corner 3 opacity') === null;
const space = () => screen.getByRole<HTMLInputElement>('radio', { checked: true });
const at = (clientX: number) => ({ clientX, clientY: 0 });

const subject: EditSubject<MeshGradientPaint> = {
  value: TWO,
  render: (value, { onInput, onChange, onCancel }, hold) => (
    <MeshEditor
      value={value} onCancel={onCancel}
      onInput={onInput && ((next) => onInput(next as unknown as MeshGradientPaint))}
      onChange={(next) => onChange?.(next as unknown as MeshGradientPaint)}
      {...hold}
    />
  ),
  drawn: () => [chip().value, range().value],
};

describeEditProtocol("MeshEditor, a corner's opacity,", {
  ...subject,
  drag: {
    target: range, from: at(40), to: at(55), past: at(70), second: () => range(1),
    // A browser sends an input only where the value moves.
    native: {
      input: ({ clientX }) => { if (gone() || range().value === String(clientX)) return; fireEvent.input(range(), { target: { value: String(clientX) } }); },
      change: () => { if (!gone()) fireEvent.change(range()); },
    },
  },
  key: { target: space, key: 'ArrowRight' },
  without: (mesh) => ({ ...mesh, patches: mesh.patches.slice(0, 1) }),
  elsewhere: (mesh) => ({
    ...mesh, interpolate: 'oklch' as const,
    patches: mesh.patches.map((p) => ({ ...p, colors: ['#ff0000ff', '#ff0000ff', p.colors[2], '#ff0000ff'] as const })),
  }),
});

describeEditProtocol("MeshEditor, a corner's color,", {
  ...subject,
  entry: {
    enter: (rgb) => fireEvent.input(chip(), { target: { value: rgb } }),
    from: '#6e36b1', to: '#112233', past: '#445566',
    leave: () => fireEvent.blur(chip()), unmount: 'cancels',
  },
});
