import { useMemo } from 'react';
import { useLatest } from '@weasel-js/react';
import { useOngoingAction } from '@weasel-js/routing/react';
import type { InvokeParams } from '@weasel-js/routing';
import type { EditCallbacks } from '@weasel-js/ui-input';
import { useControlEdits } from '../../useControlEdits';

/** What {@link useActionEdit} hands a control: the edit callbacks, and the value to draw. */
export type ActionEdit<V> = Required<EditCallbacks<V>> & {
  /** `value`, or while an edit runs, where the edit has reached: an action previews on the canvas, not in `value`. */
  shown: V;
};

/**
 * Edit callbacks that run the ongoing action `actionId`, for any control keeping the kit's edit protocol
 * (`docs/conventions.md`, "Edit callbacks"): a `Slider`, an `InlineRange` (as `onValueInput`, `onValueChange` and
 * `onValueCancel`), a paint or a curve editor. `toParams` turns the control's value into the action's params, and
 * `value` is what the control edits; draw `shown`.
 *
 * `onInput` begins the action on an edit's first preview and moves it on each one after, `onChange` ends it, and
 * `onCancel` ends it unkept, so one drag is one run of the action and one undo step, with no coalescing window.
 * A key step, which the protocol reports as a preview and its commit, is a run and an undo step of its own, as a
 * nudge is. An edit still running when the hook unmounts or takes another action ends unkept, and the rest of the
 * control's drag does nothing.
 *
 * With no action reachable, or one that refuses the edit, all three do nothing and `shown` stays `value`, as
 * `useOngoingAction`'s handle does.
 */
export function useActionEdit<Id extends string, V>(
  actionId: Id,
  toParams: (value: V) => InvokeParams<Id>,
  value: NoInfer<V>,
): ActionEdit<V> {
  const edit = useOngoingAction(actionId);
  const map = useLatest(toParams);
  const { shown, edits } = useControlEdits<V>(
    value, { onChange: (v) => edit.commit(map.current(v)), onCancel: () => edit.cancel() }, { owner: actionId },
  );
  const callbacks = useMemo(() => {
    // `mixed`: the control has settled whether its value changed, and `value` may be one of several it stands for.
    const control = edits.nested<V>(edits, () => edits.begin(undefined, { mixed: true }));
    return {
      onInput: (v: V) => {
        if (!control.over && edit.input(map.current(v))) control.onInput(v);
      },
      onChange: control.onChange,
      onCancel: control.onCancel,
    };
  }, [edit, edits, map]);
  return { ...callbacks, shown };
}
