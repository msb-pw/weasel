import { useOpenKeymap } from '@weasel-js/core';
import { formatShortcut } from '@weasel-js/gestures';

/** The keymap open on the canvas this renders inside: its name, then each key and what it does, Escape first. Empty
 *  while none is open, and mounted anyway, so the keys are announced when they appear. */
export function KeymapPanel() {
  const open = useOpenKeymap();
  return (
    <div className="boxes-keymap" role="status" aria-label="Open keymap">
      {open && (
        <>
          <strong>{open.label}</strong>
          {open.rows.map((row) => (
            <span key={row.label}>
              <kbd>{formatShortcut(row.shortcut) ?? row.gesture}</kbd> {row.label}
            </span>
          ))}
        </>
      )}
    </div>
  );
}
