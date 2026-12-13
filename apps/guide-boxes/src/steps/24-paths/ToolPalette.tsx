import { toolIdsOf, type ToolSet } from '@weasel-js/core';
import { formatShortcut } from '@weasel-js/gestures';
import { useScopedTools } from '@weasel-js/routing/react';
import { Icon } from '@weasel-js/ui';

/** A button per tool of `set` that the canvas mounts, the active one pressed: Chapter 16's palette, with each tool's
 *  glyph before its name. A tool names its glyph, and the provider's icon tables hold the drawing. */
export function ToolPalette({ set }: { set: ToolSet }) {
  const tools = useScopedTools();
  if (!tools) return null;
  return (
    <div className="paths-tools" role="toolbar" aria-label="Tools">
      {toolIdsOf([set]).map((id) => {
        const tool = tools.registry[id];
        if (!tool) return null;
        const label = tool.presentation?.label ?? id;
        const icon = tool.presentation?.icon;
        const shortcut = formatShortcut(tools.shortcuts[id]?.[0]);
        return (
          <button key={id} type="button" aria-label={label} aria-pressed={tools.active === id} onClick={() => tools.setActive(id)}>
            {icon && <Icon name={icon} size={16} />}
            {label}
            {shortcut && <kbd>{shortcut}</kbd>}
          </button>
        );
      })}
    </div>
  );
}
