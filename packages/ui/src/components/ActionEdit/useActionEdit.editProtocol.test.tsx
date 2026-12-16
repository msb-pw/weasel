import { useEffect, type ReactElement } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { useLatest } from '@weasel-js/react';
import { createDispatcher, dynamicActionId, type ActionsRegistry } from '@weasel-js/routing';
import { ActionsProvider, useActionsRegistry } from '@weasel-js/routing/react';
import type { EditCallbacks } from '@weasel-js/ui-input';
import { describeEditProtocol, type EditSubject } from '../../testing/describeEditProtocol.fixtures';
import { ColorField } from '../ColorField';
import type { HoldProps } from '../Disabled';
import { InlineRange } from '../InlineRange';
import { UnitField } from '../NumberField';
import { Slider } from '../Slider';
import { stubRect } from '../Slider/testing/stubRect';
import { useActionEdit, type ActionEdit } from './useActionEdit';

// The hook has no gesture of its own, so each case drives it through a control, and reads what its action was told.

/** The action a canvas would register: it previews where it starts and moves, keeps a commit, and puts a cancel back. */
function Preview<V>({ value, cb }: { value: V; cb: EditCallbacks<V> }): null {
  const reg = useActionsRegistry() as ActionsRegistry;
  const live = useLatest({ value, cb });
  useEffect(() => {
    const off = reg.register({
      id: 'edit',
      label: 'Edit',
      invoker: {
        timing: 'ongoing',
        start: (ctx) => {
          const from = live.current.value;
          let at = from;
          const move = (params: unknown): void => {
            at = (params as { next: V }).next;
            live.current.cb.onInput?.(at);
          };
          move(ctx.params);
          return {
            onMove: (c) => move(c.params),
            onEnd: (_, reason) => {
              if (reason === 'commit') return live.current.cb.onChange?.(at);
              live.current.cb.onInput?.(from);
              live.current.cb.onCancel?.();
            },
          };
        },
      },
    });
    reg.setDispatcher(createDispatcher({ getAction: (id) => reg.list().find((a) => a.id === id) }));
    return off;
  }, [reg, live]);
  return null;
}

function Acted<V>({ value, hold, control }: { value: V; hold: HoldProps; control: (edit: ActionEdit<V>, hold: HoldProps) => ReactElement }): ReactElement {
  return control(useActionEdit(dynamicActionId('edit'), (next: V) => ({ next }), value), hold);
}

/** `control` as the subject's, its edits run by the action, which reports them to the caller. */
function through<V>(control: (edit: ActionEdit<V>, hold: HoldProps) => ReactElement): EditSubject<V>['render'] {
  return (value, cb, hold) => (
    <ActionsProvider>
      <Preview value={value} cb={cb} />
      <Acted value={value} hold={hold} control={control} />
    </ActionsProvider>
  );
}

const thumb = () => {
  stubRect(document.querySelector('[data-slider-rail]')!, { left: 0, width: 200 });
  return screen.getByRole('slider');
};
const at = (clientX: number) => ({ clientX, clientY: 12 });

describeEditProtocol<{ value: number }[]>('useActionEdit, run by a Slider,', {
  value: [{ value: 50 }],
  render: through(({ shown, ...edit }, hold) => <Slider aria-label="Width" min={0} max={100} step={1} thumbs={shown} {...edit} {...hold} />),
  drawn: () => thumb().getAttribute('aria-valuenow'),
  drag: { target: thumb, from: at(100), to: at(110), past: at(120) },
  key: { target: thumb, key: 'ArrowRight' },
});

const range = () => screen.getByLabelText<HTMLInputElement>('Width');
describeEditProtocol<number>('useActionEdit, run by an InlineRange,', {
  value: 5,
  render: through((edit, hold) => (
    <InlineRange
      aria-label="Width" min={0} max={20} value={edit.shown}
      onValueInput={edit.onInput} onValueChange={edit.onChange} onValueCancel={edit.onCancel} {...hold}
    />
  )),
  drawn: () => range().value,
  drag: {
    target: range, from: at(5), to: at(9), past: at(12),
    // A browser sends an input only where the value moves.
    native: {
      input: ({ clientX }) => { if (range().value !== String(clientX)) fireEvent.input(range(), { target: { value: String(clientX) } }); },
      change: () => { fireEvent.change(range()); },
    },
  },
});

const chip = () => screen.getByLabelText<HTMLInputElement>('Fill');
describeEditProtocol<string>('useActionEdit, run by a ColorField,', {
  value: '#112233',
  render: through(({ shown, ...edit }, hold) => <ColorField aria-label="Fill" value={shown} {...edit} {...hold} />),
  drawn: () => chip().value,
  entry: {
    enter: (rgb) => fireEvent.input(chip(), { target: { value: rgb } }),
    from: '#112233', to: '#445566', past: '#778899',
    leave: () => fireEvent.blur(chip()), unmount: 'cancels',
  },
});

const field = () => screen.getByRole<HTMLInputElement>('spinbutton');
describeEditProtocol<number>('useActionEdit, run by a UnitField,', {
  value: 12,
  render: through(({ shown, ...edit }, hold) => <UnitField aria-label="Width" settleWhenIdle={false} value={shown} {...edit} {...hold} />),
  drawn: () => field().value,
  entry: {
    enter: (text) => { field().focus(); fireEvent.change(field(), { target: { value: text } }); },
    from: '12', to: '40', past: '80',
    leave: () => fireEvent.blur(field()), escape: () => fireEvent.keyDown(field(), { key: 'Escape' }),
    // The hook goes with its field, and ends its run unkept before the field can settle the text.
    unmount: 'cancels',
  },
  key: { target: field, key: 'ArrowUp' },
});
