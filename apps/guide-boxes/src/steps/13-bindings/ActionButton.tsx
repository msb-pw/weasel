import { useSyncExternalStore } from 'react';
import { checkEnabled, dynamicActionId, useActionsRegistry, type Action } from '@weasel-js/core';
import { actionScopeOf } from '@weasel-js/routing/react';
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

/** A button for the action registered under `id`: its label, disabled while `enabled` refuses, with the refusal's
 *  reason as its tooltip, and a click that runs it through the registry. */
export function ActionButton({ id, params, label }: ActionButtonProps) {
  const registry = useActionsRegistry();
  // Re-render when an action is registered or released, so the button finds the one it names.
  const actions = useSyncExternalStore(registry?.subscribe ?? noSubscribe, registry?.list ?? none);
  const action = actions.find((a) => a.id === id);
  // Asked where `trigger` runs it: the registry's active scope, with the deps it has there.
  const scope = actionScopeOf(registry);
  const state = action && scope?.eligibleNow(action)
    ? checkEnabled(action, scope.depsOf(action), undefined, params)
    : { enabled: false, reason: undefined };
  return (
    <Button
      disabled={!state.enabled} disabledReason={state.reason}
      onClick={() => registry?.trigger(dynamicActionId(id), params)}
    >
      {label ?? action?.label ?? id}
    </Button>
  );
}
