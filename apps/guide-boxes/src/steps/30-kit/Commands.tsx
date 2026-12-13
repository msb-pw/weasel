import { useState } from 'react';
import { BETWEEN_GESTURES, key, useCommand, type Scene } from '@weasel-js/core';
import { useScopedTools } from '@weasel-js/routing/react';
import { CommandPalette } from '@weasel-js/ui/components/CommandPalette';
import { ShortcutSheet, useShortcutSheetCommand } from '@weasel-js/ui/components/ShortcutSheet';
import type { BoxesData } from './drawBox';
import { openFromFile, saveToFile } from './file';
import { BOXES_TOOLS } from './tools';
import type { BoxesLayer } from './Boxes';

/** The ids of Boxes' own commands: what a menu row, a button, or a key names to run one. */
export const COMMANDS = { save: 'boxes.save', open: 'boxes.open', palette: 'boxes.commands' } as const;

/** The palette's key, Cmd+K on a Mac and Ctrl+K elsewhere, between gestures only. */
const PALETTE_KEY = { spec: { ...key('Mod+K'), phase: BETWEEN_GESTURES }, opts: { id: 'boxes.commands.key' } };
/** The sets the shortcut sheet lists the tools under: Boxes' palette, as one group. */
const SHEET_TOOL_SETS = [BOXES_TOOLS];

interface CommandsProps {
  scene: Scene<BoxesData, BoxesLayer>;
  /** Told what an Open did, for the status line. */
  onStatus: (status: string) => void;
}

/** Boxes' commands that are not edits of the selection, each registered as an action, and the two dialogs that list
 *  actions: the command palette and the shortcut sheet. A menu holds no code, so a callback a menu should run is
 *  registered under an id first, and then a row, a button, and a key can all name it. */
export function Commands({ scene, onStatus }: CommandsProps) {
  // `useCommand` is `defineAction` and `useAction` in one call, for a command that reads no deps.
  useCommand(COMMANDS.save, 'Save', () => saveToFile(scene));
  useCommand(COMMANDS.open, 'Open', () => void openFromFile(scene).then(onStatus));
  const [paletteOpen, setPaletteOpen] = useState(false);
  useCommand(COMMANDS.palette, 'Commands', () => setPaletteOpen(true), { keys: PALETTE_KEY });
  // The kit's own command for its sheet: `shortcuts.show`, on Shift+/.
  const [sheetOpen, setSheetOpen] = useState(false);
  useShortcutSheetCommand(() => setSheetOpen(true));
  // The tools of the canvases in scope, which the sheet lists by name beside the actions' keys.
  const tools = useScopedTools();
  return (
    <>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <ShortcutSheet open={sheetOpen} onOpenChange={setSheetOpen} tools={tools} toolSets={SHEET_TOOL_SETS} />
    </>
  );
}
