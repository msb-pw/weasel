import { useSyncExternalStore } from 'react';
import { actionShortcuts, dynamicActionId, useActionsRegistry, type Action, type ActionItem } from '@weasel-js/core';
import { formatShortcut } from '@weasel-js/gestures';
import { reasonLabel, useActionStates, type ActionState } from '@weasel-js/ui/components/ActionBar';
import { Button } from '@weasel-js/ui/components/Button';

const NONE: readonly Action[] = [];
const noSubscribe = () => () => {};
const none = () => NONE;

interface ActionButtonProps {
  /** The action's id. A prop is an id known only at run time, so its params go unchecked. */
  id: string;
  /** What a click passes the action, as a key binding's params would. */
  params?: Readonly<Record<string, unknown>>;
  /** The button's text, in place of the action's own label. */
  label?: string;
}

/** A button for the action registered under `id`: its label, with its key in its tooltip, disabled while `enabled`
 *  refuses, with the refusal's reason as its tooltip instead, and a click that runs it through the registry. */
export function ActionButton({ id, params, label }: ActionButtonProps) {
  const registry = useActionsRegistry();
  // Re-render when an action is registered or released, so the button finds the one it names.
  const actions = useSyncExternalStore(registry?.subscribe ?? noSubscribe, registry?.list ?? none);
  const action = actions.find((a) => a.id === id);
  const text = label ?? action?.label ?? id;
  // What the kit's own bars show of an action. The hook asks `enabled` where `trigger` would run it, and asks again
  // when a canvas says its scene, selection, or history changed, so this button redraws without Boxes rendering.
  const items: ActionItem[] = action
    ? [{ key: id, action, label: text, tags: action.tags ?? [], ...(params ? { params } : {}) }]
    : [];
  const state: ActionState | undefined = useActionStates(items)[0];
  // A reason from the kit's closed set reads in the kit's words, which a refused key's toast uses too.
  const reason = state?.disabledReason === undefined ? undefined : reasonLabel(state.disabledReason);
  // The key is read back from the action's own bindings, never written down twice; with params, only a key that
  // passes them, so "Nudge right 10" shows Shift+Right.
  const shortcut = action && formatShortcut(actionShortcuts(action, params, 'key')[0]);
  return (
    <Button
      disabled={state?.disabled ?? true} disabledReason={reason} shortcut={shortcut}
      onClick={() => registry?.trigger(dynamicActionId(id), params)}
    >
      {text}
    </Button>
  );
}
