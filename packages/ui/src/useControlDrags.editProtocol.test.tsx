/** The endings of an edit driven by `editRun` on `useControlDrags`, for a drag that opens each way. */
import { useRef } from 'react';
import type { EditCallbacks } from '@weasel-js/ui-input';
import { editRun } from '@weasel-js/routing';
import { useControlDrags } from '@weasel-js/routing/react';
import type { HoldProps } from './components/Disabled';
import { describeEditProtocol } from './testing/describeEditProtocol.fixtures';
import { useControlEdits } from './useControlEdits';

type Stops = readonly number[];

/** A number per thumb, a pixel to the unit; one drag moves the first, as a timeline's key does. */
function Track({ value, cb, hold, opens }: { value: Stops; cb: EditCallbacks<Stops>; hold: HoldProps; opens: 'press' | 'travel' }) {
  const root = useRef<HTMLDivElement | null>(null);
  const refuses = hold.disabled === true || hold.readOnly === true;
  const { shown, edits } = useControlEdits(value, cb, { refuses });
  useControlDrags(root, [{
    id: 'thumb.move', label: 'Move', opens,
    begin: ({ at }) => {
      const edit = edits.begin<number>({ read: (all) => (all.length > 1 ? all[0] : undefined), write: (all, v) => [v, ...all.slice(1)] });
      const from = value[0]!;
      return edit && editRun(edit, (to) => from + to.x - at.x);
    },
  }]);
  return (
    <div ref={root}>
      <button
        type="button" data-testid="thumb" data-at={shown[0]}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowRight') return;
          e.preventDefault();
          edits.step([value[0]! + 1, ...value.slice(1)]);
        }}
      />
    </div>
  );
}

const thumb = (): HTMLElement => document.querySelector<HTMLElement>('[data-testid=thumb]')!;

for (const opens of ['press', 'travel'] as const) {
  describeEditProtocol<Stops>(`a control drag that opens on ${opens}`, {
    value: [10.5, 90],
    render: (value, cb, hold) => <Track value={value} cb={cb} hold={hold} opens={opens} />,
    drawn: () => thumb().dataset.at,
    drag: {
      target: thumb,
      from: { clientX: 100, clientY: 0 }, to: { clientX: 120, clientY: 0 }, past: { clientX: 140, clientY: 0 },
    },
    key: { target: thumb, key: 'ArrowRight' },
    without: (all) => all.slice(1),
    elsewhere: (all) => [...all.slice(0, 1), 95],
  });
}
