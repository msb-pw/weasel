import type { KeyboardEvent, MouseEvent } from 'react';
import { icon } from '../../icons.gen';
import { Icon } from '../Icon/Icon';
import { Focusable, Tooltip, TooltipTrigger } from '../Tooltip';
import s from './ColorField.module.css';

/** Props for {@link ClearColor}. */
export interface ClearColorProps {
  /** The field's name: the button reads `Clear <name>`. */
  name: string;
  onClear: () => void;
  /** Nothing to clear, or the field takes no edit: drawn, and takes no press. */
  disabled: boolean;
}

/**
 * The button beside a color swatch that unsets its color. A span with a button's role and keys, not a `<button>`,
 * as a row's reset is: inside a row's `<label>` a button would take the row's name off the swatch, and a press on
 * it would open the picker.
 */
export function ClearColor({ name, onClear, disabled }: ClearColorProps) {
  const press = (e: MouseEvent | KeyboardEvent): void => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) onClear();
  };
  return (
    <TooltipTrigger>
      <Focusable isDisabled={disabled}>
        <span
          role="button"
          tabIndex={disabled ? undefined : 0}
          aria-label={`Clear ${name}`}
          aria-disabled={disabled || undefined}
          className={s.clear}
          onClick={press}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' && e.key !== ' ') return;
            if (e.repeat) e.preventDefault();
            else press(e);
          }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <Icon name={icon('close')} size={12} />
        </span>
      </Focusable>
      <Tooltip>{`Clear ${name}`}</Tooltip>
    </TooltipTrigger>
  );
}
