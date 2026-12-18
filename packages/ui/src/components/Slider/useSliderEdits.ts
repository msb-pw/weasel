import type { ControlEdits, EditCallbacks } from '@weasel-js/ui-input';
import { useControlEdits } from '../../useControlEdits';
import type { SliderProps, Thumb } from './types';
import { useSliderHold, type SliderHold } from './useSliderHold';

/** A slider's hold, the edits of its thumb list under it, and its props with the list to draw in place of the caller's. */
export function useSliderEdits<T extends Thumb, P extends SliderProps<T>>(given: P): {
  props: P;
  hold: SliderHold;
  edits: ControlEdits<readonly T[]>;
} {
  const hold = useSliderHold(given);
  const held = hold.callbacks(given);
  const { onInput, onChange, onCancel } = held;
  // Every list the edits send is one they built, so the caller is handed an array of its own.
  const { shown: thumbs, edits } = useControlEdits<readonly T[]>(
    given.thumbs, { onInput, onChange, onCancel } as EditCallbacks<readonly T[]>, { refuses: hold.refuses },
  );
  return { props: { ...held, thumbs }, hold, edits };
}
