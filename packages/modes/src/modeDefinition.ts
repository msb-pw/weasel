import { capabilitiesAllowed, IMPLICIT_TAGS, type AllowedCapabilities, type CapabilityTag } from './capabilities';

/** How a mode tints the workspace — the area around the page — so the user
 *  can see at a glance which mode is active. */
export interface WorkspaceVisual {
  tint?: string;
  gradient?: 'top-down' | 'bottom-up';
  intensity?: number;
}

/** A mode's key chord (`'Escape'`, `'Mod+Alt+T'`), or one per platform: `apple` on macOS and iOS, `other`
 *  everywhere else. A platform left out has no key there, and the mode is left from a menu or the palette. */
export type ModeShortcut = string | { readonly apple?: string; readonly other?: string };

/** The chord `shortcut` names on an Apple platform or off one, or `undefined` for none. */
export function shortcutOn(shortcut: ModeShortcut | undefined, apple: boolean): string | undefined {
  if (shortcut === undefined || typeof shortcut === 'string') return shortcut;
  return apple ? shortcut.apple : shortcut.other;
}

/** How a mode is entered. */
export interface ModeEntry {
  shortcut?: ModeShortcut;
  /** `'double-click-target'`: double-clicking a node enters the mode on that node. Which nodes is
   *  `targets`; `createModeTriggersContribution` in `@weasel-js/core` turns the pair into a canvas binding. */
  trigger?: 'double-click-target';
  /** The routing kinds a double-click enters this mode on — the `Hit.kind` vocabulary a
   *  binding's `kind:<k>` target reads, so `'path'` or an app's own `'group'`. A trigger with no
   *  targets binds nothing, for a mode whose entry follows something else (text-edit, which the
   *  edit opening enters). */
  targets?: readonly string[];
}

/**
 * A mode: an app-level editing context that narrows which tools are usable and
 * how the workspace looks. Tools live inside modes; a tool is never "in" one.
 *
 * `kind` picks the lifecycle. A `soft` mode (path-edit, text-edit)
 * is a scoped context with no commit ceremony — while it is open every edit
 * inside it is independently undoable, and `exit` is non-destructive. A machine
 * lands the session as one undoable step on leaving unless it was made with
 * `journalSoftModes: () => false`. A `strict` mode
 * (free-transform, crop) is a transaction: the whole session collapses to one
 * undoable step and leaving requires an explicit `commit` or `cancel`.
 *
 * The shortcut fields (`entry`, `exit`, `discard`, `commit`, `cancel`) are {@link ModeShortcut}s that
 * `createModeShortcutsContribution` in `@weasel-js/routing` turns into dispatcher bindings,
 * each live only while the mode it acts on is (or, for `entry`, while another soft mode is).
 */
export interface ModeDefinition {
  id: string;
  /** Human-readable name for chrome — a breadcrumb, a status bar. Falls back
   *  to `id`; read it through {@link modeLabel}. */
  label?: string;
  /** One sentence on what the mode is for, for a tooltip or a hint line. */
  description?: string;
  kind: 'soft' | 'strict';
  /** The capability tags this mode allows beyond IMPLICIT_TAGS: a list, which refuses every tag it leaves out, or
   *  `{ except }`, which allows every tag but those, an app's own included. */
  allows: CapabilityTag[] | { except: CapabilityTag[] };
  /** When true, out-of-target objects dim at the renderer layer. */
  scoping: boolean;
  workspace?: WorkspaceVisual;
  entry?: ModeEntry;
  exit?: { shortcut?: ModeShortcut };
  commit?: { shortcut?: ModeShortcut };
  cancel?: { shortcut?: ModeShortcut };
  /** Leave a soft mode and throw its session away, where `exit` keeps it to
   *  resume. */
  discard?: { shortcut?: ModeShortcut };
  /**
   * The tool the mode starts on. Entering the mode activates it and leaving
   * restores the tool active at entry; the key that leaves the mode, pressed
   * with another tool on, returns to it instead. Ignored where the canvas
   * mounts no tool by that id.
   */
  defaultTool?: string;
}

/** A mode's display name: its `label`, else its `id`. */
export function modeLabel(mode: ModeDefinition): string {
  return mode.label ?? mode.id;
}

/** The tool `mode` starts on, when `has` says the canvas mounts it; else null. */
export function defaultToolOf(mode: ModeDefinition, has: (toolId: string) => boolean): string | null {
  const id = mode.defaultTool;
  return id !== undefined && has(id) ? id : null;
}

/** True iff a tool carrying `toolTags` is eligible for `mode`. */
export function eligibleForMode(mode: ModeDefinition, toolTags: readonly CapabilityTag[]): boolean {
  return capabilitiesAllowed(allowedCapabilitiesOf(mode), toolTags);
}

/** What `mode` permits: its `allows` plus `IMPLICIT_TAGS`. A list gives a `Set`; `{ except }` gives every tag but
 *  those it names, and never refuses an implicit one. */
export function allowedCapabilitiesOf(mode: ModeDefinition): AllowedCapabilities {
  const { allows } = mode;
  if (Array.isArray(allows)) return new Set<string>([...allows, ...IMPLICIT_TAGS]);
  const barred = new Set<string>(allows.except.filter((tag) => !IMPLICIT_TAGS.includes(tag)));
  return { has: (tag) => !barred.has(tag) };
}
