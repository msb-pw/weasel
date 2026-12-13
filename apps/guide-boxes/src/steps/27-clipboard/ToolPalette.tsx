import { toolIdsOf, type ToolSet } from '@weasel-js/core';
import { formatShortcut } from '@weasel-js/gestures';
import { useScopedTools } from '@weasel-js/routing/react';

/** A button for each tool `set` names, from the tools a canvas in scope mounts: its label and its key, pressed while
 *  it is the active tool, and a click that makes it active. Draws nothing until a canvas has mounted. */
export function ToolPalette({ set }: { set: ToolSet }) {
  const tools = useScopedTools();
  if (!tools) return null;
  return (
    <div className="boxes-toolbar boxes-tools" role="toolbar" aria-label="Tools">
      {toolIdsOf([set]).map((id) => {
        const tool = tools.registry[id];
        if (!tool) return null;
        const label = tool.presentation?.label ?? id;
        // The key `tool.activate` binds for it, read back as Chapter 15's buttons read theirs.
        const shortcut = formatShortcut(tools.shortcuts[id]?.[0]);
        return (
          <button key={id} type="button" aria-label={label} aria-pressed={tools.active === id} onClick={() => tools.setActive(id)}>
            {label}
            {shortcut && <kbd>{shortcut}</kbd>}
          </button>
        );
      })}
    </div>
  );
}
