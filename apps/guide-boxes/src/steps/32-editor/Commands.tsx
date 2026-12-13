import { useState } from 'react';
import { BETWEEN_GESTURES, key, useCommand, type Scene } from '@weasel-js/core';
import { useNewCommand, useOpenCommand, usePublishEditorTools, useSaveCommand } from '@weasel-js/editor';
import { useScopedTools } from '@weasel-js/routing/react';
import { CommandPalette } from '@weasel-js/ui/components/CommandPalette';
import { loadFirstDocument } from './document';
import type { BoxesData } from './drawBox';
import { openFromFile, saveToFile } from './file';
import { BOXES_TOOLS } from './tools';
import type { BoxesLayer } from './Boxes';

/** The ids of Boxes' own commands: what a menu row, a button, or a key names to run one. */
export const COMMANDS = {
  new: 'boxes.new', open: 'boxes.open', save: 'boxes.save', palette: 'boxes.commands',
} as const;

/** The palette's key, Cmd+K on a Mac and Ctrl+K elsewhere, between gestures only. */
const PALETTE_KEY = { spec: { ...key('Mod+K'), phase: BETWEEN_GESTURES }, opts: { id: 'boxes.commands.key' } };
/** The sets the shortcut sheet lists the tools under: Boxes' palette, as one group. */
const SHEET_TOOL_SETS = [BOXES_TOOLS];

interface CommandsProps {
  scene: Scene<BoxesData, BoxesLayer>;
  /** Told what a New or an Open did, for the status line. */
  onStatus: (status: string) => void;
  /** Told that the scene holds another document: a new one, or a file's. */
  onDocument: () => void;
}

/** Boxes' commands that are not edits of the selection, each registered as an action at the app's root, and the
 *  command palette. The frame runs a root command's key whichever canvas holds the keys, and with none holding them. */
export function Commands({ scene, onStatus, onDocument }: CommandsProps) {
  // The frame's file hooks are `useCommand` with the usual key bound: Alt+N, Mod+O, and Mod+S. What each command
  // does is still Boxes': the frame knows nothing of the file's format, or of where it is kept.
  useNewCommand(COMMANDS.new, 'New', () => {
    loadFirstDocument(scene);
    onStatus('New document');
    onDocument();
  });
  useOpenCommand(COMMANDS.open, 'Open', () => void openFromFile(scene).then(({ loaded, status }) => {
    onStatus(status);
    if (loaded) onDocument();
  }));
  useSaveCommand(COMMANDS.save, 'Save', () => saveToFile(scene));
  const [paletteOpen, setPaletteOpen] = useState(false);
  useCommand(COMMANDS.palette, 'Commands', () => setPaletteOpen(true), { keys: PALETTE_KEY });
  // The frame draws the shortcut sheet and registers the command that opens it. It lists the tools published to it:
  // those of the canvases in scope, grouped as Boxes' palette groups them.
  usePublishEditorTools(useScopedTools(), SHEET_TOOL_SETS);
  // The frame mounts no palette, so this one is still Boxes'.
  return <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />;
}
